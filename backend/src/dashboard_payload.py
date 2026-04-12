"""
Structured dashboard data for interactive charts (JSON), separate from static PNG export.
"""
from __future__ import annotations

import math
from datetime import datetime, timezone

import numpy as np
import pandas as pd

from src.json_cleaner import clean_for_json


def _finite(x: float) -> float:
    if x is None or (isinstance(x, float) and (math.isnan(x) or math.isinf(x))):
        return 0.0
    return float(x)


def _box_stats(values: list[float]) -> dict | None:
    arr = np.array([v for v in values if v is not None and not (isinstance(v, float) and math.isnan(v))], dtype=float)
    if arr.size == 0:
        return None
    return {
        "min": _finite(float(np.min(arr))),
        "q1": _finite(float(np.percentile(arr, 25))),
        "median": _finite(float(np.percentile(arr, 50))),
        "q3": _finite(float(np.percentile(arr, 75))),
        "max": _finite(float(np.max(arr))),
        "n": int(arr.size),
    }


def build_dashboard_payload(df: pd.DataFrame, target: str) -> dict:
    if target not in df.columns:
        return {"error": "Invalid target column"}

    n_rows = int(len(df))
    n_all_cols = len(df.columns)
    target_series = df[target]
    target_missing_pct = round(float(target_series.isna().mean() * 100), 2)

    numeric_cols = df.select_dtypes(include=[np.number]).columns.tolist()
    numeric_cols = [c for c in numeric_cols if c != target]
    cat_cols = df.select_dtypes(exclude=[np.number]).columns.tolist()
    cat_cols = [c for c in cat_cols if c != target]
    n_features = len(numeric_cols) + len(cat_cols)

    is_target_num = pd.api.types.is_numeric_dtype(df[target])

    kpis: list[dict] = [
        {"id": "rows", "label": "Rows", "value": n_rows, "format": "int", "hint": "Dataset size"},
        {
            "id": "features",
            "label": "Input features",
            "value": n_features,
            "format": "int",
            "hint": "Columns excluding target",
        },
        {
            "id": "numeric",
            "label": "Numeric features",
            "value": len(numeric_cols),
            "format": "int",
            "hint": "For correlations & distributions",
        },
        {
            "id": "target_missing",
            "label": "Target missing",
            "value": target_missing_pct,
            "format": "pct",
            "hint": "% of rows with no target",
        },
    ]

    if is_target_num:
        ts = pd.to_numeric(target_series, errors="coerce").dropna()
        if len(ts) > 0:
            kpis.append(
                {
                    "id": "target_mean",
                    "label": "Target mean",
                    "value": round(float(ts.mean()), 4),
                    "format": "float",
                    "hint": "Average target value",
                }
            )
            kpis.append(
                {
                    "id": "target_std",
                    "label": "Target std dev",
                    "value": round(float(ts.std()), 4),
                    "format": "float",
                    "hint": "Spread of target",
                }
            )
    else:
        vc = target_series.dropna().astype(str)
        n_classes = int(vc.nunique())
        kpis.append(
            {
                "id": "classes",
                "label": "Target classes",
                "value": n_classes,
                "format": "int",
                "hint": "Distinct categories",
            }
        )
        if n_classes > 1:
            props = vc.value_counts(normalize=True)
            imbalance = round(float(props.max() / max(props.min(), 1e-9)), 2)
            kpis.append(
                {
                    "id": "imbalance",
                    "label": "Class imbalance ratio",
                    "value": imbalance,
                    "format": "float",
                    "hint": "Max / min class share",
                }
            )

    panels: list[dict] = []

    # —— Target distribution ——
    if is_target_num:
        s = pd.to_numeric(target_series, errors="coerce").dropna()
        nb = min(24, max(8, int(np.sqrt(max(len(s), 1)))))
        counts, edges = np.histogram(s, bins=nb)
        hist_data = []
        for i, c in enumerate(counts):
            if c <= 0:
                continue
            hist_data.append(
                {
                    "label": f"{edges[i]:.3g}–{edges[i + 1]:.3g}",
                    "value": int(c),
                    "x0": float(edges[i]),
                    "x1": float(edges[i + 1]),
                }
            )
        panels.append(
            {
                "id": "target_dist",
                "title": f"Target: {target} (distribution)",
                "chart": "histogram",
                "data": hist_data,
            }
        )
    else:
        vc = target_series.astype(str).value_counts()
        bar_data = [{"name": str(k)[:40], "value": int(v)} for k, v in vc.items()]
        panels.append(
            {
                "id": "target_dist",
                "title": f"Target: {target} (class counts)",
                "chart": "bar",
                "data": bar_data,
            }
        )

    # —— Primary feature distribution ——
    primary_num = numeric_cols[0] if numeric_cols else None
    if primary_num:
        s = pd.to_numeric(df[primary_num], errors="coerce").dropna()
        nb = min(22, max(8, int(np.sqrt(max(len(s), 1)))))
        counts, edges = np.histogram(s, bins=nb)
        hist_data = []
        for i, c in enumerate(counts):
            if c <= 0:
                continue
            hist_data.append(
                {
                    "label": f"{edges[i]:.3g}–{edges[i + 1]:.3g}",
                    "value": int(c),
                }
            )
        panels.append(
            {
                "id": "feature_dist",
                "title": f"Feature: {primary_num}",
                "chart": "histogram",
                "data": hist_data,
                "subtitle": "First numeric feature (excluding target)",
            }
        )

    # —— Relationship: categorical target + numeric OR numeric target + numeric feature ——
    if not is_target_num and primary_num:
        boxes = []
        for cat in target_series.dropna().astype(str).unique()[:12]:
            mask = target_series.astype(str) == cat
            vals = pd.to_numeric(df.loc[mask, primary_num], errors="coerce").dropna().tolist()
            if len(vals) > 400:
                rng = np.random.default_rng(42)
                pick = rng.choice(len(vals), size=400, replace=False)
                vals = [vals[i] for i in sorted(pick.tolist())]
            st = _box_stats(vals)
            if st:
                boxes.append({"category": str(cat)[:32], **st})
        if boxes:
            panels.append(
                {
                    "id": "target_feature",
                    "title": f"{primary_num} by {target}",
                    "chart": "boxplot",
                    "data": boxes,
                }
            )
    elif is_target_num and primary_num:
        sub = df[[primary_num, target]].apply(pd.to_numeric, errors="coerce").dropna()
        if len(sub) > 0:
            sub = sub.sample(min(700, len(sub)), random_state=42)
            scatter = [
                {"x": _finite(float(r[primary_num])), "y": _finite(float(r[target]))}
                for _, r in sub.iterrows()
            ]
            panels.append(
                {
                    "id": "target_feature",
                    "title": f"{target} vs {primary_num}",
                    "chart": "scatter",
                    "data": scatter,
                }
            )

    # —— Correlation heatmap (numeric subset) ——
    heat_cols = numeric_cols[:10]
    if is_target_num and target not in heat_cols:
        heat_cols = [target] + heat_cols
        heat_cols = heat_cols[:10]
    if len(heat_cols) >= 2:
        sub = df[heat_cols].apply(pd.to_numeric, errors="coerce")
        C = sub.corr()
        labels = [str(c)[:14] for c in C.columns]
        matrix = []
        for i in range(len(C)):
            row = []
            for j in range(len(C)):
                v = C.iloc[i, j]
                row.append(_finite(float(v)) if pd.notna(v) else 0.0)
            matrix.append(row)
        panels.append(
            {
                "id": "correlation",
                "title": "Feature correlation matrix",
                "chart": "heatmap",
                "labels": labels,
                "matrix": matrix,
            }
        )
    elif len(numeric_cols) >= 1 and is_target_num:
        t = pd.to_numeric(df[target], errors="coerce")
        cors = []
        for c in numeric_cols[:14]:
            s = pd.to_numeric(df[c], errors="coerce")
            valid = t.notna() & s.notna()
            if valid.sum() < 5:
                continue
            r = float(s[valid].corr(t[valid]))
            if not math.isnan(r):
                cors.append({"name": str(c)[:20], "value": _finite(r)})
        cors.sort(key=lambda x: abs(x["value"]), reverse=True)
        if cors:
            panels.append(
                {
                    "id": "correlation",
                    "title": f"Correlation with {target}",
                    "chart": "bar",
                    "data": cors,
                }
            )

    meta = {
        "target": target,
        "targetKind": "numeric" if is_target_num else "categorical",
        "primaryNumericFeature": primary_num,
        "generatedAt": datetime.now(timezone.utc).isoformat(),
        "columnCount": n_all_cols,
        "columns": list(df.columns)
    }

    return clean_for_json(
        {
            "meta": meta,
            "kpis": kpis,
            "panels": panels,
        }
    )
