"""
Structured dashboard payload for interactive charts.

Design principle:
  eda_summary already did the hard analytical work (correlations, missing %,
  skewness, outlier %, feature stability, cardinality…).  This module READS
  those pre-computed signals and only touches the raw DataFrame where it
  genuinely needs row-level data: histogram bins, scatter samples, box stats.
"""
from __future__ import annotations

import math
from datetime import datetime, timezone

import numpy as np
import pandas as pd

from src.json_cleaner import clean_for_json


# ── Formatting helpers ────────────────────────────────────────────────────────

def _finite(x: float) -> float:
    if x is None or (isinstance(x, float) and (math.isnan(x) or math.isinf(x))):
        return 0.0
    return float(x)


def _smart_num(val: float) -> str:
    """Compact human-readable number — no scientific notation ever."""
    if val != val or math.isinf(val):
        return "0"
    abs_val = abs(val)
    if abs_val == 0:
        return "0"
    if abs_val >= 1_000_000:
        return f"{val / 1_000_000:.2g}M"
    if abs_val >= 10_000:
        return f"{val / 1_000:.3g}K"
    if abs_val >= 1_000:
        return f"{val / 1_000:.2g}K"
    if abs_val >= 100:
        return f"{val:.0f}"
    if abs_val >= 10:
        return f"{val:.1f}"
    if abs_val >= 1:
        return f"{val:.2f}"
    if abs_val >= 0.001:
        return f"{val:.3f}"
    return f"{val:.2e}"


def _bin_label(lo: float, hi: float) -> str:
    return f"{_smart_num(lo)} – {_smart_num(hi)}"


# ── Row-level helpers (only these touch raw df) ───────────────────────────────

def _make_histogram(df: pd.DataFrame, col: str, max_bins: int = 22) -> list[dict]:
    s = pd.to_numeric(df[col], errors="coerce").dropna()
    if len(s) < 2:
        return []
    nb = min(max_bins, max(8, int(np.sqrt(len(s)))))
    counts, edges = np.histogram(s, bins=nb)
    return [
        {
            "label": _bin_label(edges[i], edges[i + 1]),
            "value": int(c),
            "x0": float(edges[i]),
            "x1": float(edges[i + 1]),
        }
        for i, c in enumerate(counts)
        if c > 0
    ]


def _box_stats(values: list[float]) -> dict | None:
    arr = np.array(
        [v for v in values if v is not None and not (isinstance(v, float) and math.isnan(v))],
        dtype=float,
    )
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


def _pearson_r(s1: pd.Series, s2: pd.Series) -> float | None:
    valid = s1.notna() & s2.notna()
    if valid.sum() < 5:
        return None
    r = float(s1[valid].corr(s2[valid]))
    return None if math.isnan(r) else r


# ── Feature ranking ───────────────────────────────────────────────────────────

def _rank_features_numeric_target(
    df: pd.DataFrame,
    target: str,
    numeric_cols: list[str],
    top_n: int = 6,
) -> list[tuple[str, float]]:
    """Return (col, r) sorted by |r| with target. Raw df needed for target corr."""
    t = pd.to_numeric(df[target], errors="coerce")
    ranked = []
    for c in numeric_cols:
        s = pd.to_numeric(df[c], errors="coerce")
        r = _pearson_r(t, s)
        if r is not None:
            ranked.append((c, r))
    ranked.sort(key=lambda x: abs(x[1]), reverse=True)
    return ranked[:top_n]


def _rank_features_cat_target(
    numeric_cols: list[str],
    eda_summary: dict,
    top_n: int = 6,
) -> list[str]:
    """
    For a categorical target, rank features using EDA-computed signals.
    feature_stability is a penalty score (0-1); higher = more problematic.
    We want high-variance, non-degenerate features at the top, so we combine
    stability (as a signal of activity) with scale spread.
    """
    stability = eda_summary.get("feature_stability") or {}
    scale_spread = eda_summary.get("scale_spread") or {}
    max_spread = max(scale_spread.values(), default=1) or 1

    def _interest(col: str) -> float:
        s = stability.get(col, 0.0)       # higher = more signal (outlier/skew present)
        spread = scale_spread.get(col, 0)
        return s + 0.3 * (spread / max_spread)

    ranked = sorted(
        [c for c in numeric_cols if c in stability or c in scale_spread],
        key=_interest,
        reverse=True,
    )
    return ranked[:top_n]


# ── Main builder ──────────────────────────────────────────────────────────────

def build_dashboard_payload(
    df: pd.DataFrame,
    target: str,
    eda_summary: dict | None = None,
) -> dict:
    if target not in df.columns:
        return {"error": "Invalid target column"}

    # Graceful fallback if called without eda_summary (e.g. in tests)
    if eda_summary is None:
        from src.eda_engine import run_eda
        eda_summary = run_eda(df, target)

    # ── Read everything from EDA signals (no recomputation) ──────────────────
    numeric_cols: list[str] = [c for c in (eda_summary.get("numerical_columns") or []) if c != target]
    cat_cols: list[str] = [c for c in (eda_summary.get("categorical_columns") or []) if c != target]
    n_features = len(numeric_cols) + len(cat_cols)

    missing_pct: dict      = eda_summary.get("missing_percentage") or {}
    skewness: dict         = eda_summary.get("skewness") or {}
    outlier_pct: dict      = eda_summary.get("outlier_percentage") or {}
    cardinality: dict      = eda_summary.get("categorical_cardinality") or {}
    feature_stability: dict = eda_summary.get("feature_stability") or {}
    high_missing: list     = eda_summary.get("high_missing_columns") or []
    high_skew: list        = eda_summary.get("high_skew_columns") or []
    corr_pairs: list       = eda_summary.get("multicollinearity_pairs") or []
    dataset_flags: dict    = eda_summary.get("dataset_flags") or {}

    n_rows = int(len(df))
    n_all_cols = len(df.columns)
    target_series = df[target]
    target_missing_pct = round(float(missing_pct.get(target, float(target_series.isna().mean()) * 100)), 2)
    is_target_num = pd.api.types.is_numeric_dtype(df[target])

    # ── KPIs ──────────────────────────────────────────────────────────────────
    kpis: list[dict] = [
        {"id": "rows",           "label": "Rows",            "value": n_rows,              "format": "int",   "hint": "Total dataset size"},
        {"id": "features",       "label": "Input features",  "value": n_features,          "format": "int",   "hint": "All columns except target"},
        {"id": "numeric",        "label": "Numeric features","value": len(numeric_cols),   "format": "int",   "hint": "Numeric columns (target excluded)"},
        {"id": "target_missing", "label": "Target missing",  "value": target_missing_pct, "format": "pct",   "hint": "% of rows with no target value"},
    ]

    if is_target_num:
        ts = pd.to_numeric(target_series, errors="coerce").dropna()
        if len(ts) > 0:
            kpis += [
                {"id": "target_mean", "label": "Target mean",    "value": round(float(ts.mean()), 4), "format": "float", "hint": "Average target value"},
                {"id": "target_std",  "label": "Target std dev", "value": round(float(ts.std()), 4),  "format": "float", "hint": "Standard deviation of target"},
            ]
    else:
        vc = target_series.dropna().astype(str)
        n_classes = int(vc.nunique())
        kpis.append({"id": "classes", "label": "Target classes", "value": n_classes, "format": "int", "hint": "Distinct categories in target"})
        if n_classes > 1:
            props = vc.value_counts(normalize=True)
            imbalance = round(float(props.max() / max(props.min(), 1e-9)), 2)
            kpis.append({"id": "imbalance", "label": "Imbalance ratio", "value": imbalance, "format": "float", "hint": "Largest / smallest class proportion"})

    # EDA-sourced KPI extras
    if dataset_flags.get("has_outliers"):
        n_outlier_cols = sum(1 for v in outlier_pct.values() if v > 5)
        kpis.append({"id": "outlier_cols", "label": "Outlier columns", "value": n_outlier_cols, "format": "int", "hint": "Features with >5% values outside IQR"})
    if high_missing:
        kpis.append({"id": "high_missing_cols", "label": "High-missing cols", "value": len(high_missing), "format": "int", "hint": "Columns with >30% missing (EDA threshold)"})

    panels: list[dict] = []

    # ── Panel 1 — Target distribution ─────────────────────────────────────────
    if is_target_num:
        hist_data = _make_histogram(df, target)
        ts = pd.to_numeric(target_series, errors="coerce").dropna()
        sk = skewness.get(target, 0)
        panels.append({
            "id": "target_dist",
            "title": f"{target} — Distribution",
            "subtitle": (
                f"Numeric target · {len(ts):,} non-null rows · "
                f"mean {_smart_num(float(ts.mean()))}, std {_smart_num(float(ts.std()))}"
                + (f" · skew {sk:+.2f}" if abs(sk) > 0.5 else "")
            ),
            "chart": "histogram",
            "data": hist_data,
        })
    else:
        vc = target_series.astype(str).value_counts()
        total = vc.sum()
        panels.append({
            "id": "target_dist",
            "title": f"{target} — Class Counts",
            "subtitle": f"Categorical target · {len(vc)} unique classes · {total:,} non-null rows",
            "chart": "bar",
            "data": [{"name": str(k)[:40], "value": int(v), "pct": round(v / total * 100, 1)} for k, v in vc.items()],
        })

    # ── Panel 2 — Feature relevance (numeric target = correlations bar) ────────
    if is_target_num:
        ranked_pairs = _rank_features_numeric_target(df, target, numeric_cols, top_n=12)
        top_features = [c for c, _ in ranked_pairs[:6]]

        cors = []
        for c, r in ranked_pairs:
            label = c[:26] + (" ⚠" if c in high_skew else "")
            cors.append({"name": label, "value": _finite(r)})
        if cors:
            panels.append({
                "id": "correlation",
                "title": f"Feature Correlations with {target}",
                "subtitle": "Pearson r — blue = positive, red = negative · ⚠ = high-skew feature flagged by EDA",
                "chart": "bar",
                "data": cors,
            })
    else:
        top_features = _rank_features_cat_target(numeric_cols, eda_summary, top_n=6)

    # ── Panel 3 & 4 — Top feature distributions ────────────────────────────────
    for feat in top_features[:2]:
        hist_data = _make_histogram(df, feat)
        if not hist_data:
            continue

        s = pd.to_numeric(df[feat], errors="coerce").dropna()
        sk = skewness.get(feat, 0)
        op = outlier_pct.get(feat, 0)
        mp = missing_pct.get(feat, 0)

        # Build subtitle from EDA signals — no recomputation
        flags = []
        if abs(sk) > 1:
            flags.append(f"skew {sk:+.2f}")
        if op > 5:
            flags.append(f"{op:.1f}% outliers")
        if mp > 0:
            flags.append(f"{mp:.1f}% missing")

        if is_target_num:
            # We already computed this in ranked_pairs
            r_val = next((r for c, r in ranked_pairs if c == feat), None)
            corr_hint = f" · r = {r_val:+.2f} with {target}" if r_val is not None else ""
        else:
            corr_hint = ""

        subtitle = (
            f"mean {_smart_num(float(s.mean()))}, std {_smart_num(float(s.std()))}"
            f"{corr_hint}"
            + (f" · {', '.join(flags)}" if flags else "")
        )
        panels.append({
            "id": f"feat_dist_{feat}",
            "title": f"{feat} — Distribution",
            "subtitle": subtitle,
            "chart": "histogram",
            "data": hist_data,
        })

    # ── Panel 5 — Best feature vs target ──────────────────────────────────────
    best_feature = top_features[0] if top_features else None

    if best_feature:
        if not is_target_num:
            boxes = []
            for cat in target_series.dropna().astype(str).unique()[:15]:
                mask = target_series.astype(str) == cat
                vals = pd.to_numeric(df.loc[mask, best_feature], errors="coerce").dropna().tolist()
                if len(vals) > 500:
                    rng = np.random.default_rng(42)
                    pick = rng.choice(len(vals), size=500, replace=False)
                    vals = [vals[i] for i in sorted(pick.tolist())]
                st = _box_stats(vals)
                if st:
                    boxes.append({"category": str(cat)[:32], **st})
            if boxes:
                sk = skewness.get(best_feature, 0)
                stab = feature_stability.get(best_feature, 0)
                panels.append({
                    "id": "target_feature",
                    "title": f"{best_feature} by {target}",
                    "subtitle": (
                        f"Box plot — selected by EDA stability score ({stab:.2f})"
                        + (f" · skew {sk:+.2f}" if abs(sk) > 0.5 else "")
                    ),
                    "chart": "boxplot",
                    "data": boxes,
                })
        else:
            sub = df[[best_feature, target]].apply(pd.to_numeric, errors="coerce").dropna()
            if len(sub) > 0:
                sub_sample = sub.sample(min(700, len(sub)), random_state=42)
                scatter = [
                    {"x": _finite(float(row[best_feature])), "y": _finite(float(row[target]))}
                    for _, row in sub_sample.iterrows()
                ]
                r_val = next((r for c, r in ranked_pairs if c == best_feature), None)
                r_label = f"r = {r_val:+.3f}" if r_val is not None else ""
                panels.append({
                    "id": "target_feature",
                    "title": f"{target} vs {best_feature}",
                    "subtitle": f"Scatter — highest-correlated feature · {r_label} · {len(sub_sample):,} sampled points",
                    "chart": "scatter",
                    "data": scatter,
                })

    # ── Panel 6 — Correlation heatmap (top-ranked features, not random cols) ───
    heat_cols = top_features[:8] if len(top_features) >= 3 else numeric_cols[:8]
    if is_target_num and target not in heat_cols:
        heat_cols = [target] + heat_cols[:7]

    if len(heat_cols) >= 3:
        sub = df[heat_cols].apply(pd.to_numeric, errors="coerce")
        C = sub.corr()
        labels = [str(c)[:16] for c in C.columns]
        matrix = [
            [_finite(float(C.iloc[i, j])) if pd.notna(C.iloc[i, j]) else 0.0 for j in range(len(C))]
            for i in range(len(C))
        ]
        panels.append({
            "id": "heatmap",
            "title": "Correlation Heatmap",
            "subtitle": (
                f"Top {len(heat_cols)} features by target relevance"
                + (f" · {len(corr_pairs)} multicollinear pair(s) detected by EDA" if corr_pairs else "")
            ),
            "chart": "heatmap",
            "labels": labels,
            "matrix": matrix,
        })

    # ── Panel 7 — Feature stability (straight from EDA, zero recompute) ────────
    if feature_stability:
        stability_sorted = sorted(feature_stability.items(), key=lambda x: x[1], reverse=True)[:15]
        panels.append({
            "id": "feature_stability",
            "title": "Feature Stability Scores",
            "subtitle": "EDA signal: weighted sum of missing % + skew + outlier % per feature · higher = more problematic",
            "chart": "bar",
            "data": [{"name": c[:28], "value": round(v, 3)} for c, v in stability_sorted],
        })

    # ── Panel 8 — Missing values (straight from EDA missing_percentage) ────────
    missing_features = {c: v for c, v in missing_pct.items() if v > 0 and c != target}
    if missing_features:
        missing_sorted = sorted(missing_features.items(), key=lambda x: x[1], reverse=True)[:15]
        panels.append({
            "id": "missing_values",
            "title": "Missing Values by Feature",
            "subtitle": (
                f"{len(missing_features)} features have missing data · "
                f"{len(high_missing)} above 30% threshold"
            ),
            "chart": "bar",
            "data": [{"name": c[:28], "value": round(v, 1)} for c, v in missing_sorted],
        })

    # ── Panel 9 — Categorical distributions (cardinality from EDA) ────────────
    for cat_col in cat_cols[:3]:
        n_unique = cardinality.get(cat_col, df[cat_col].nunique())
        if n_unique > 20:
            continue  # EDA already flagged high cardinality; skip unreadable bars
        vc = df[cat_col].astype(str).value_counts()
        panels.append({
            "id": f"cat_dist_{cat_col}",
            "title": f"{cat_col} — Value Counts",
            "subtitle": f"Categorical feature · {n_unique} unique values",
            "chart": "bar",
            "data": [{"name": str(k)[:32], "value": int(v)} for k, v in vc.items()],
        })

    # ── Meta ──────────────────────────────────────────────────────────────────
    meta = {
        "target": target,
        "targetKind": "numeric" if is_target_num else "categorical",
        "topFeatures": top_features,
        "primaryNumericFeature": best_feature,
        "edaFlags": dataset_flags,
        "generatedAt": datetime.now(timezone.utc).isoformat(),
        "columnCount": n_all_cols,
        "columns": list(df.columns),
    }

    return clean_for_json({"meta": meta, "kpis": kpis, "panels": panels})
