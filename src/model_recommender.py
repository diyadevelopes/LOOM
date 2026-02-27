# src/model_recommender.py

def recommend_model_family(task_type, analysis):

    n_rows = analysis["n_rows"]
    n_cols = analysis["n_cols"]

    recommendation = {}

    if task_type in ["binary_classification", "multiclass_classification"]:

        if n_rows < 5000 and n_cols < 50:
            recommendation["primary"] = "tree_based"
            recommendation["secondary"] = "linear_model"

        elif n_cols > 100:
            recommendation["primary"] = "linear_model"
            recommendation["secondary"] = "tree_based"

        else:
            recommendation["primary"] = "tree_based"
            recommendation["secondary"] = "neural_network"

    elif task_type == "regression":

        if n_cols < 30:
            recommendation["primary"] = "linear_model"
            recommendation["secondary"] = "tree_based"
        else:
            recommendation["primary"] = "tree_based"
            recommendation["secondary"] = "neural_network"

    else:
        recommendation["primary"] = "exploration_required"

    return recommendation
