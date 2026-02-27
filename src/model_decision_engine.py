# src/model_decision_engine.py

from src.dataset_analyzer import analyze_dataset
from src.target_detector import detect_target_candidates
from src.task_inference import infer_task_type
from src.model_recommender import recommend_model_family

def generate_model_decision_output(df):

    analysis = analyze_dataset(df)

    target_candidates = detect_target_candidates(df, analysis)

    selected_target = target_candidates[0] if target_candidates else None

    inferred_task = infer_task_type(df, selected_target)

    model_recommendation = recommend_model_family(inferred_task, analysis)

    output = {
        "dataset_summary": analysis,
        "target_candidates": target_candidates,
        "selected_target": selected_target,
        "inferred_task": inferred_task,
        "model_family_recommendation": model_recommendation
    }

    return output
