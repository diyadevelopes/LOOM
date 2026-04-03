import numpy as np

def score_target_column(df, col, analysis):

    score = 0
    reasons = []

    col_lower = col.lower()
    n_rows = analysis["n_rows"]

    unique_vals = df[col].nunique(dropna=False)
    unique_ratio = unique_vals / n_rows

    # ----------------------------------
    # 1️⃣ Name-based scoring
    # ----------------------------------

    strong_keywords = ["target","label","class","outcome","result","status"]

    if any(keyword in col_lower for keyword in strong_keywords):
        score += 5
        reasons.append("Column name suggests it is a prediction target")

    # ----------------------------------
    # 2️⃣ Binary column
    # ----------------------------------

    if unique_vals == 2:
        score += 3
        reasons.append("Binary variable suitable for classification")

        value_counts = df[col].value_counts(normalize=True)

        if value_counts.min() > 0.2:
            score += 2
            reasons.append("Balanced distribution across classes")

    # ----------------------------------
    # 3️⃣ Low-cardinality categorical
    # ----------------------------------

    if col in analysis["categorical_cols"] and 2 < unique_vals <= 15:
        score += 2
        reasons.append("Low-cardinality categorical variable")

    # ----------------------------------
    # 4️⃣ Regression-style numeric
    # ----------------------------------

    if col in analysis["numeric_cols"] and 5 < unique_vals < 0.5 * n_rows:
        score += 2
        reasons.append("Numeric variable suitable for regression")

    # ----------------------------------
    # 5️⃣ Position bias
    # ----------------------------------

    col_index = list(df.columns).index(col)

    if col_index > 0.7 * len(df.columns):
        score += 1
        reasons.append("Column appears near the end of dataset")

    # ----------------------------------
    # 6️⃣ Penalize high uniqueness
    # ----------------------------------

    if unique_ratio > 0.8:
        score -= 5
        reasons.append("High uniqueness — likely identifier")

    return score, reasons


def select_best_target(df, candidates, analysis):

    if not candidates:
        return None

    scored = []

    for col in candidates:

        score, reasons = score_target_column(df, col, analysis)

        scored.append({
            "column": col,
            "score": score,
            "reasons": reasons
        })

    scored.sort(key=lambda x: x["score"], reverse=True)

    return scored[0]