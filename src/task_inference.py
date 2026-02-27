# src/task_inference.py

def infer_task_type(df, target_col):

    if target_col is None:
        return "unsupervised"

    n_unique = df[target_col].nunique()
    total_rows = df.shape[0]
    dtype = df[target_col].dtype

    unique_ratio = n_unique / total_rows

    if n_unique == 2:
        return "binary_classification"

    elif n_unique < 15 and unique_ratio < 0.2:
        return "multiclass_classification"

    elif dtype in ["int64", "float64"] and unique_ratio > 0.3:
        return "regression"

    else:
        return "needs_user_confirmation"
