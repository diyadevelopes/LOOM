def generate_preprocessing_plan(eda_summary, task_type, model_family, df):

    preprocessing_plan = {
        "drop_columns": {},
        "imputation": {},
        "encoding": {},
        "transformation": {},
        "scaling": None,
        "feature_selection": None,
        "imbalance_handling": None,
        "dimensionality_reduction": None,
        "outlier_handling": None
    }

    n_rows = eda_summary["n_rows"]
    n_features = eda_summary["n_features"]

    # =====================================================
    # DROP STRATEGY
    # =====================================================

    for col in df.columns:

        if df[col].nunique() == n_rows:
            preprocessing_plan["drop_columns"][col] = {
                "reason": "Column has unique value per row (ID-like feature)"
            }

        elif any(k in col.lower() for k in ["id", "uuid", "name"]):
            preprocessing_plan["drop_columns"][col] = {
                "reason": "Column name suggests identifier or non-generalizable feature"
            }

    for col, pct in eda_summary["missing_percentage"].items():
        if pct > 60:
            preprocessing_plan["drop_columns"][col] = {
                "reason": f"High missing percentage ({pct}%) > 60%"
            }

    for col in eda_summary["low_variance_columns"]:
        preprocessing_plan["drop_columns"][col] = {
            "reason": "Low variance feature — minimal predictive value"
        }

    # =====================================================
    # IMPUTATION
    # =====================================================

    for col, pct in eda_summary["missing_percentage"].items():

        if col in preprocessing_plan["drop_columns"]:
            continue

        if pct > 0:

            if col in eda_summary["numerical_columns"]:
                method = "median" if pct > 30 else "mean"
            else:
                method = "most_frequent"

            preprocessing_plan["imputation"][col] = {
                "method": method,
                "reason": f"{pct}% missing values detected"
            }

    # =====================================================
    # ENCODING
    # =====================================================

    for col, card in eda_summary["categorical_cardinality"].items():

        if col in preprocessing_plan["drop_columns"]:
            continue

        if card <= 10:

            if model_family == "tree_based":
                method = "label"
                reason = "Tree-based models handle ordinal encoding safely"
            else:
                method = "onehot"
                reason = "Low cardinality feature for non-tree model"

        elif card <= 50:

            if task_type != "unsupervised":
                method = "target"
                reason = "Medium cardinality — target encoding reduces dimensionality"
            else:
                method = "frequency"
                reason = "Unsupervised task — target encoding not allowed"

        else:

            method = "target" if task_type != "unsupervised" else "drop"
            reason = "High cardinality categorical feature"

            if method == "drop":
                preprocessing_plan["drop_columns"][col] = {
                    "reason": "High cardinality unsuitable for unsupervised learning"
                }
                continue

        preprocessing_plan["encoding"][col] = {
            "method": method,
            "reason": reason
        }

    # =====================================================
    # TRANSFORMATIONS
    # =====================================================

    for col in eda_summary["high_skew_columns"]:

        preprocessing_plan["transformation"][col] = {
            "method": "log_transform",
            "reason": "High skewness detected"
        }

    # =====================================================
    # SCALING
    # =====================================================

    if model_family in ["linear_model", "distance_based", "neural_network"]:

        method = "standard_scaler"
        reason = "Selected model family is scale-sensitive"

        if eda_summary["dataset_flags"]["has_outliers"]:
            method = "robust_scaler"
            reason = "Outliers detected — using robust scaling"

        preprocessing_plan["scaling"] = {
            "method": method,
            "reason": reason
        }

    # =====================================================
    # IMBALANCE HANDLING
    # =====================================================

    if task_type in ["binary_classification", "multiclass_classification"]:

        imbalance_ratio = eda_summary.get("class_imbalance_ratio", 0)

        if imbalance_ratio > 0.4:

            if model_family == "tree_based":
                method = "class_weight"
                reason = f"Class imbalance ratio {imbalance_ratio} detected"
            else:
                method = "smote"
                reason = f"Class imbalance ratio {imbalance_ratio} detected"

            preprocessing_plan["imbalance_handling"] = {
                "method": method,
                "reason": reason
            }

    # =====================================================
    # FEATURE SELECTION
    # =====================================================

    if eda_summary["multicollinearity_score"] > 0:

        preprocessing_plan["feature_selection"] = {
            "method": "remove_correlated_features",
            "reason": "High multicollinearity detected"
        }

    # =====================================================
    # DIMENSIONALITY REDUCTION
    # =====================================================

    if n_features > 100:

        preprocessing_plan["dimensionality_reduction"] = {
            "method": "pca",
            "reason": "High feature dimensionality"
        }

    # =====================================================
    # OUTLIER HANDLING
    # =====================================================

    if eda_summary["dataset_flags"]["has_outliers"]:

        preprocessing_plan["outlier_handling"] = {
            "method": "iqr_capping",
            "reason": "Outliers detected in numerical features"
        }

    return preprocessing_plan