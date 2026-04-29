import pandas as pd
import numpy as np

from sklearn.model_selection import train_test_split
from sklearn.metrics import accuracy_score, mean_squared_error, r2_score
from sklearn.ensemble import RandomForestClassifier, RandomForestRegressor
from sklearn.linear_model import LogisticRegression, LinearRegression
from sklearn.preprocessing import LabelEncoder


def get_model(task_type, model_family):
    if model_family == "neural_network":
        model_family = "tree_based"

    if task_type in ["binary_classification", "multiclass_classification"]:
        if model_family == "tree_based":
            return RandomForestClassifier(n_estimators=100, random_state=42)
        return LogisticRegression(max_iter=1000)

    if task_type == "regression":
        if model_family == "tree_based":
            return RandomForestRegressor(n_estimators=100, random_state=42)
        return LinearRegression()

    return None


def prepare_for_model(df, target_col, task_type):
    df = df.copy()

    if target_col not in df.columns:
        return None, None

    df = df.dropna()

    if len(df) < 10:
        return None, None

    X = df.drop(columns=[target_col])
    y = df[target_col]

    # Encode categorical features safely
    for col in X.columns:
        if not pd.api.types.is_numeric_dtype(X[col]):
            le = LabelEncoder()
            X[col] = le.fit_transform(X[col].astype(str))

    # Encode classification target safely
    if task_type in ["binary_classification", "multiclass_classification"]:
        if not pd.api.types.is_numeric_dtype(y):
            le = LabelEncoder()
            y = le.fit_transform(y.astype(str))

    # Regression target must be numeric
    if task_type == "regression":
        y = pd.to_numeric(y, errors="coerce")
        valid = ~pd.isna(y)
        X = X.loc[valid]
        y = y.loc[valid]

    return X, y


def evaluate_model(df, target_col, task_type, model_family):
    X, y = prepare_for_model(df, target_col, task_type)

    if X is None or y is None or len(X) < 10:
        return None

    model = get_model(task_type, model_family)

    if model is None:
        return None

    try:
        stratify = y if task_type in ["binary_classification", "multiclass_classification"] else None

        try:
            X_train, X_test, y_train, y_test = train_test_split(
                X,
                y,
                test_size=0.2,
                random_state=42,
                stratify=stratify
            )
        except Exception:
            X_train, X_test, y_train, y_test = train_test_split(
                X,
                y,
                test_size=0.2,
                random_state=42
            )

        model.fit(X_train, y_train)
        preds = model.predict(X_test)

        if task_type in ["binary_classification", "multiclass_classification"]:
            score = accuracy_score(y_test, preds)
            metric = "accuracy"
        else:
            score = r2_score(y_test, preds)
            metric = "r2_score"

        return {
            "metric": metric,
            "score": round(float(score), 4)
        }

    except Exception as e:
        print("Model evaluation failed:", e)
        return None