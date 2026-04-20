import numpy as np
import pandas as pd


def generate_dashboard(df, target):
    numeric_cols = df.select_dtypes(include=[np.number]).columns.tolist()
    categorical_cols = df.select_dtypes(exclude=[np.number]).columns.tolist()

    sample_df = df.copy()

    if len(sample_df) > 1000:
        sample_df = sample_df.sample(1000, random_state=42)

    sample_df = sample_df.replace({np.nan: None})

    corr_matrix = {}
    if len(numeric_cols) > 1:
        corr_df = df[numeric_cols].corr().fillna(0).round(3)
        corr_matrix = corr_df.to_dict()

    return {
        "target_column": target,
        "all_columns": df.columns.tolist(),
        "numeric_columns": numeric_cols,
        "categorical_columns": categorical_cols,
        "preview_rows": sample_df.to_dict(orient="records"),
        "correlation_matrix": corr_matrix
    }