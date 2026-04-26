import pandas as pd
import numpy as np


def generate_custom_chart(df, chart_type, x, y=None):

    panel = {
        "id": f"custom_{chart_type}_{x}_{y or 'none'}",
        "title": f"{chart_type.upper()} — {x}" + (f" vs {y}" if y else ""),
        "chart": chart_type,
        "x": x,
        "y": y,
        "data": [],
        "source": "user"
    }

    # ───────────────────────── BAR ─────────────────────────
    if chart_type == "bar":
        counts = df[x].astype(str).value_counts()

        panel["data"] = [
            {"name": str(k), "value": int(v)}
            for k, v in counts.items()
        ]

    # ───────────────────────── HISTOGRAM ─────────────────────────
    elif chart_type == "histogram":
        s = pd.to_numeric(df[x], errors="coerce").dropna()

        if len(s) == 0:
            return panel

        counts, bins = np.histogram(s, bins=15)

        panel["data"] = [
            {
                "label": f"{bins[i]:.2f} - {bins[i+1]:.2f}",
                "value": int(counts[i])
            }
            for i in range(len(counts))
            if counts[i] > 0
        ]

    # ───────────────────────── SCATTER ─────────────────────────
    elif chart_type == "scatter" and y:

        sub = df[[x, y]].apply(pd.to_numeric, errors="coerce").dropna()

        if len(sub) == 0:
            return panel

        sub = sub.sample(min(len(sub), 500), random_state=42)

        panel["data"] = [
            {"x": float(r[x]), "y": float(r[y])}
            for _, r in sub.iterrows()
        ]

    # ───────────────────────── BOXPLOT ─────────────────────────
    elif chart_type == "box" and y:

        grouped = df.groupby(x)[y]

        boxes = []

        for cat, values in grouped:
            vals = pd.to_numeric(values, errors="coerce").dropna()

            if len(vals) < 5:
                continue

            boxes.append({
                "category": str(cat),
                "min": float(vals.min()),
                "q1": float(vals.quantile(0.25)),
                "median": float(vals.median()),
                "q3": float(vals.quantile(0.75)),
                "max": float(vals.max()),
                "n": int(len(vals))
            })

        panel["data"] = boxes

    return panel