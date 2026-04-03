def generate_insights(eda_summary):

    insights = []

    n_rows = eda_summary.get("n_rows", 0)
    n_features = eda_summary.get("n_features", 0)

    insights.append(
        f"The dataset contains {n_rows} rows and {n_features} features."
    )

    high_missing = eda_summary.get("high_missing_columns", [])
    moderate_missing = eda_summary.get("moderate_missing_columns", [])

    if high_missing:
        insights.append(
            f"High missing values detected in: {', '.join(high_missing[:3])}."
        )
    elif moderate_missing:
        insights.append(
            f"Moderate missing values present in {len(moderate_missing)} columns."
        )

    high_skew = eda_summary.get("high_skew_columns", [])

    if high_skew:
        insights.append(
            f"{len(high_skew)} numerical features show strong skewness."
        )

    dataset_flags = eda_summary.get("dataset_flags", {})

    if dataset_flags.get("has_outliers"):
        insights.append("Outliers detected in numerical features.")

    corr_pairs = eda_summary.get("multicollinearity_pairs", [])

    if corr_pairs:
        pair = corr_pairs[0]
        insights.append(
            f"Strong correlation detected between {pair['col1']} and {pair['col2']}."
        )

    if dataset_flags.get("encoding_risk"):
        insights.append(
            "High cardinality categorical features detected."
        )

    if dataset_flags.get("needs_scaling"):
        insights.append(
            "Feature scaling recommended due to wide value ranges."
        )

    return insights