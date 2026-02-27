"""
EDA Signals Engine (Task-Agnostic)
----------------------------------
Generates structured dataset signals for:
- Preprocessing decision engine
- UI display layer
- Pipeline generation module

This is a rule-driven EDA layer (NOT AutoML).
It DOES NOT infer task type or model family.
"""

import os
import json
import numpy as np
import pandas as pd

from scipy.stats import skew, kurtosis


# ==========================================================
# Utility Functions
# ==========================================================

def detect_id_columns(df):
    """Detect ID-like columns (unique per row)."""
    return [col for col in df.columns if df[col].nunique() == len(df)]


def detect_column_types(df, feature_cols):
    """Detect numerical and categorical columns."""
    numerical_cols = df[feature_cols].select_dtypes(include=np.number).columns.tolist()
    categorical_cols = df[feature_cols].select_dtypes(exclude=np.number).columns.tolist()
    return numerical_cols, categorical_cols


def compute_missing_signals(df, feature_cols):
    missing_pct = (df[feature_cols].isnull().mean() * 100).round(2).to_dict()

    high_missing = [c for c, p in missing_pct.items() if p > 30]
    moderate_missing = [c for c, p in missing_pct.items() if 5 < p <= 30]

    return missing_pct, high_missing, moderate_missing


def compute_categorical_signals(df, categorical_cols):
    cardinality = {c: df[c].nunique() for c in categorical_cols}

    dominant_ratio = {}
    for col in categorical_cols:
        top = df[col].value_counts(normalize=True, dropna=False).iloc[0]
        dominant_ratio[col] = round(top * 100, 2)

    high_cardinality = [c for c, v in cardinality.items() if v > 10]

    encoding_risk = [
        c for c in categorical_cols
        if cardinality.get(c, 0) > 20 and dominant_ratio.get(c, 0) < 20
    ]

    return cardinality, dominant_ratio, high_cardinality, encoding_risk


def compute_numerical_signals(df, numerical_cols):

    skewness = {}
    kurtosis_vals = {}

    for col in numerical_cols:
        series = df[col].dropna()
        if len(series) > 0:
            skewness[col] = round(skew(series), 3)
            kurtosis_vals[col] = round(kurtosis(series), 3)
        else:
            skewness[col] = 0
            kurtosis_vals[col] = 0

    high_skew = [c for c, v in skewness.items() if abs(v) > 1]

    def outlier_pct(series):
        q1 = series.quantile(0.25)
        q3 = series.quantile(0.75)
        iqr = q3 - q1
        mask = (series < q1 - 1.5 * iqr) | (series > q3 + 1.5 * iqr)
        return round(mask.mean() * 100, 2)

    outlier_percentage = {
        c: outlier_pct(df[c].dropna())
        for c in numerical_cols
    }

    variance = df[numerical_cols].var().round(5).to_dict()
    low_variance = [c for c, v in variance.items() if v < 0.01]

    scale_spread = {}
    for col in numerical_cols:
        series = df[col].dropna()
        if len(series) > 0:
            spread = series.max() - series.min()
            scale_spread[col] = float(round(spread, 2))
        else:
            scale_spread[col] = 0.0

    scaling_needed = any(v > 50 for v in scale_spread.values())

    return (
        skewness,
        kurtosis_vals,
        high_skew,
        outlier_percentage,
        variance,
        low_variance,
        scale_spread,
        scaling_needed
    )


def compute_correlation_signals(df, numerical_cols):
    corr_matrix = df[numerical_cols].corr()

    high_corr_pairs = []
    for i in range(len(corr_matrix.columns)):
        for j in range(i):
            val = corr_matrix.iloc[i, j]
            if abs(val) > 0.75:
                high_corr_pairs.append({
                    "col1": corr_matrix.columns[i],
                    "col2": corr_matrix.columns[j],
                    "corr": round(float(val), 2)
                })

    multicollinearity_score = len(high_corr_pairs)

    return high_corr_pairs, multicollinearity_score


def compute_feature_stability(missing_pct, skewness, outlier_percentage, numerical_cols):

    feature_stability = {}

    for col in numerical_cols:

        missing_penalty = min(missing_pct.get(col, 0) / 100, 1)
        skew_penalty = min(abs(skewness.get(col, 0)) / 3, 1)
        outlier_penalty = min(outlier_percentage.get(col, 0) / 20, 1)

        score = (
            0.4 * missing_penalty +
            0.3 * skew_penalty +
            0.3 * outlier_penalty
        )

        feature_stability[col] = round(score, 3)

    return feature_stability



# ==========================================================
# Main EDA Engine
# ==========================================================

def run_eda(df, target_col):

    

    id_cols = detect_id_columns(df)
    feature_cols = [c for c in df.columns if c not in id_cols + [target_col]]

    numerical_cols, categorical_cols = detect_column_types(df, feature_cols)

    # Missing
    missing_pct, high_missing, moderate_missing = compute_missing_signals(df, feature_cols)

    # Categorical
    cardinality, dominant_ratio, high_cardinality, encoding_risk = \
        compute_categorical_signals(df, categorical_cols)

    # Numerical
    (
        skewness,
        kurtosis_vals,
        high_skew,
        outlier_percentage,
        variance,
        low_variance,
        scale_spread,
        scaling_needed
    ) = compute_numerical_signals(df, numerical_cols)

    # Correlation
    high_corr_pairs, multicollinearity_score = \
        compute_correlation_signals(df, numerical_cols)

    # Feature stability
    feature_stability = compute_feature_stability(
        missing_pct, skewness, outlier_percentage, numerical_cols
    )

    # Dataset size signals
    n_rows = df.shape[0]
    n_features = len(feature_cols)

    num_ratio = round(len(numerical_cols) / max(1, n_features), 2)
    cat_ratio = round(len(categorical_cols) / max(1, n_features), 2)

    # Dataset flags (PURE DATA FLAGS)
    dataset_flags = {
        "has_high_missing": len(high_missing) > 0,
        "has_high_skew": len(high_skew) > 0,
        "has_multicollinearity": multicollinearity_score > 0,
        "needs_scaling": scaling_needed,
        "has_outliers": any(v > 5 for v in outlier_percentage.values()),
        "encoding_risk": len(encoding_risk) > 0
    }

    eda_summary = {
        "dataset_shape": df.shape,
        "n_rows": n_rows,
        "n_features": n_features,

        "target_column": target_col,

        "numerical_columns": numerical_cols,
        "categorical_columns": categorical_cols,
        "numerical_ratio": num_ratio,
        "categorical_ratio": cat_ratio,

        "missing_percentage": missing_pct,
        "high_missing_columns": high_missing,
        "moderate_missing_columns": moderate_missing,

        "categorical_cardinality": cardinality,
        "dominant_ratio": dominant_ratio,
        "high_cardinality_columns": high_cardinality,
        "encoding_risk_columns": encoding_risk,

        "skewness": skewness,
        "kurtosis": kurtosis_vals,
        "high_skew_columns": high_skew,

        "outlier_percentage": outlier_percentage,
        "variance": variance,
        "low_variance_columns": low_variance,

        "multicollinearity_pairs": high_corr_pairs,
        "multicollinearity_score": multicollinearity_score,

        "scale_spread": scale_spread,

        "feature_stability": feature_stability,

        "dataset_flags": dataset_flags
    }

    return eda_summary