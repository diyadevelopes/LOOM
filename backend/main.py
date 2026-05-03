from contextlib import asynccontextmanager
import os
import json
import io

import pandas as pd
from fastapi import FastAPI, UploadFile, File, Form
from fastapi.middleware.cors import CORSMiddleware

from src.auth_api import activity_router, auth_router, init_auth_db
from src.model_decision_engine import generate_model_decision_output
from src.eda_engine import run_eda
from src.preprocessing_planner import generate_preprocessing_plan
from src.preprocessing_executor import apply_preprocessing_plan
from src.model_evaluator import evaluate_model
from src.task_inference import infer_task_type
from src.model_recommender import recommend_model_family
from src.dataset_analyzer import analyze_dataset
from src.dashboard_generator import generate_dashboard
from src.dashboard_payload import build_dashboard_payload
from src.insight_generator import generate_insights
from src.quality_engine import compute_dataset_quality
from src.target_ranker import score_target_column
from src.json_cleaner import clean_for_json


@asynccontextmanager
async def lifespan(app: FastAPI):
    init_auth_db()
    yield


app = FastAPI(lifespan=lifespan)

_cors = os.environ.get("CORS_ALLOW_ORIGINS", "http://localhost:5173")
_cors_origins = [o.strip() for o in _cors.split(",") if o.strip()]

app.add_middleware(
    CORSMiddleware,
    allow_origins=_cors_origins,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(auth_router)
app.include_router(activity_router)


@app.get("/")
def root():
    return {"message": "Loom Backend Running 🚀"}


@app.post("/analyze-dataset")
async def analyze_dataset_endpoint(file: UploadFile = File(...)):
    contents = await file.read()

    try:
        df = pd.read_csv(io.StringIO(contents.decode("utf-8")))
    except Exception:
        return {"error": "Invalid CSV file"}

    result = generate_model_decision_output(df)
    return clean_for_json(result)


@app.post("/run-eda")
async def run_eda_endpoint(
    file: UploadFile = File(...),
    target_col: str = Form("")
):
    contents = await file.read()

    try:
        df = pd.read_csv(io.StringIO(contents.decode("utf-8")))
    except Exception:
        return {"error": "Invalid CSV file"}

    if target_col and target_col not in df.columns:
        return {"error": "Invalid target column"}

    eda_summary = run_eda(df, target_col)
    insights = generate_insights(eda_summary)
    quality = compute_dataset_quality(eda_summary)

    return clean_for_json({
        "eda_summary": eda_summary,
        "insights": insights,
        "dataset_quality": quality
    })


@app.post("/generate-preprocessing-plan")
async def generate_preprocessing_plan_endpoint(
    file: UploadFile = File(...),
    target_col: str = Form(""),
    task_type: str = Form(""),
    model_family: str = Form(""),
    imputation_overrides: str = Form("{}"),
):

    contents = await file.read()

    try:
        df = pd.read_csv(io.StringIO(contents.decode("utf-8")))
    except Exception:
        return {"error": "Invalid CSV file"}

    if target_col and target_col not in df.columns:
        return {"error": "Invalid target column"}

    try:
        overrides = json.loads(imputation_overrides or "{}")
        if not isinstance(overrides, dict):
            overrides = {}
    except json.JSONDecodeError:
        overrides = {}

    eda_summary = run_eda(df, target_col)

    plan = generate_preprocessing_plan(
        eda_summary=eda_summary,
        task_type=task_type,
        model_family=model_family,
        df=df,
        imputation_overrides=overrides,
    )

    return clean_for_json(plan)


@app.post("/execute-pipeline")
async def execute_pipeline_endpoint(
    file: UploadFile = File(...),
    target_col: str = Form(...),
    task_type: str = Form(...),
    model_family: str = Form(...),
    imputation_overrides: str = Form("{}"),
):
    contents = await file.read()

    try:
        df = pd.read_csv(io.StringIO(contents.decode("utf-8")))
    except Exception:
        return {"error": "Invalid CSV file"}

    if not target_col or target_col not in df.columns:
        return {"error": "Invalid target column"}

    try:
        overrides = json.loads(imputation_overrides or "{}")
        if not isinstance(overrides, dict):
            overrides = {}
    except json.JSONDecodeError:
        overrides = {}

    eda_summary = run_eda(df, target_col)

    plan = generate_preprocessing_plan(
        eda_summary=eda_summary,
        task_type=task_type,
        model_family=model_family,
        df=df,
        imputation_overrides=overrides,
    )

    before_eval = evaluate_model(
        df=df,
        target_col=target_col,
        task_type=task_type,
        model_family=model_family,
    )

    processed_df = apply_preprocessing_plan(
        df=df,
        plan=plan,
        target_col=target_col,
    )

    after_eval = evaluate_model(
        df=processed_df,
        target_col=target_col,
        task_type=task_type,
        model_family=model_family,
    )

    before_score = before_eval["score"] if before_eval else None
    after_score = after_eval["score"] if after_eval else None

    metric = None
    if after_eval:
        metric = after_eval.get("metric")
    elif before_eval:
        metric = before_eval.get("metric")

    improvement = None
    improvement_percentage = None

    if before_score is not None and after_score is not None:
        improvement = round(after_score - before_score, 4)

        if before_score != 0:
            improvement_percentage = round((improvement / abs(before_score)) * 100, 2)

    preview = processed_df.head(10).to_dict(orient="records")
    csv_data = processed_df.to_csv(index=False)

    return clean_for_json({
        "preprocessing_plan": plan,
        "metric": metric,
        "before_score": before_score,
        "after_score": after_score,
        "before_evaluation": before_eval,
        "after_evaluation": after_eval,
        "improvement": improvement,
        "improvement_percentage": improvement_percentage,
        "preview": preview,
        "columns": list(processed_df.columns),
        "shape": {
            "rows": int(processed_df.shape[0]),
            "columns": int(processed_df.shape[1]),
        },
        "csv": csv_data,
    })

@app.post("/recompute-decision")
async def recompute_decision(
    file: UploadFile = File(...),
    target_col: str = Form(...),
    task_type: str = Form("")
):
    contents = await file.read()

    try:
        df = pd.read_csv(io.StringIO(contents.decode("utf-8")))
    except Exception:
        return {"error": "Invalid CSV file"}

    if not target_col or target_col not in df.columns:
        return clean_for_json({
            "selected_target": None,
            "inferred_task": None,
            "model_family_recommendation": None,
            "confidence": None,
            "reasons": []
        })

    analysis = analyze_dataset(df)
    auto_inferred_task = infer_task_type(df, target_col)

    if not task_type:
        task_type = auto_inferred_task

    model_recommendation = recommend_model_family(task_type, analysis)

    score, reasons = score_target_column(df, target_col, analysis)

    if score >= 7:
        confidence = "Strong target candidate"
    elif score >= 4:
        confidence = "Moderate target candidate"
    else:
        confidence = "Weak target candidate"

    return clean_for_json({
        "selected_target": target_col,
        "inferred_task": task_type,
        "auto_inferred_task": auto_inferred_task,
        "target_score": score,
        "model_family_recommendation": model_recommendation,
        "confidence": confidence,
        "target_confidence": confidence,
        "reasons": reasons,
        "target_reasons": reasons,
    })






# dashboard work


@app.post("/generate-dashboard")
async def generate_dashboard_endpoint(
    file: UploadFile = File(...),
    target_col: str = Form("")
):

    contents = await file.read()

    try:
        df = pd.read_csv(io.StringIO(contents.decode("utf-8")))
    except Exception:
        return {"error": "Invalid CSV file"}

    charts = generate_dashboard(df, target_col)

    return clean_for_json({"charts": charts})


@app.post("/dashboard-data")
async def dashboard_data_endpoint(
    file: UploadFile = File(...),
    target_col: str = Form(""),
):
    contents = await file.read()

    try:
        df = pd.read_csv(io.StringIO(contents.decode("utf-8")))
    except Exception:
        return {"error": "Invalid CSV file"}

    if target_col and target_col not in df.columns:
        return {"error": "Invalid target column"}

    payload = build_dashboard_payload(df, target_col)

    # ✅ IMPORTANT FIX: send dataset columns to frontend
    if "meta" not in payload or payload["meta"] is None:
        payload["meta"] = {}

    payload["meta"]["columns"] = list(df.columns)

    return clean_for_json(payload)


@app.post("/custom-chart")
async def custom_chart_endpoint(
    file: UploadFile = File(...),
    chart_type: str = Form(...),
    x_col: str = Form(""),
    y_col: str = Form(""),
    group_col: str = Form(""),
    aggregation: str = Form("none"),
):
    contents = await file.read()

    try:
        df = pd.read_csv(io.StringIO(contents.decode("utf-8")))
    except Exception:
        return {"error": "Invalid CSV file"}

    if chart_type != "correlation" and x_col not in df.columns:
        return {"error": "Invalid X column"}

    if y_col and y_col not in df.columns:
        return {"error": "Invalid Y column"}

    if group_col and group_col not in df.columns:
        return {"error": "Invalid grouping column"}

    from src.custom_chart_engine import generate_custom_chart

    panel = generate_custom_chart(
        df=df,
        chart_type=chart_type,
        x=x_col,
        y=y_col,
        group_col=group_col,
        aggregation=aggregation,
    )

    if not panel.get("data"):
        return {"error": "Not enough valid data to generate this chart"}

    return clean_for_json(panel)