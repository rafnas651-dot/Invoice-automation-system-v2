"""
Evaluation Router — API endpoints to trigger benchmark evaluation and retrieve research metrics.
Used for academic research evaluation (OCR CER/WER, Anomaly Precision/Recall, Latency).
"""

from typing import Any, Dict
from fastapi import APIRouter
from services.evaluation_service import run_comprehensive_evaluation

router = APIRouter(prefix="/evaluation", tags=["Research & Evaluation"])


@router.get("/run")
async def run_evaluation() -> Dict[str, Any]:
    """Execute evaluation benchmark against the ground-truth dataset."""
    return run_comprehensive_evaluation()


@router.get("/summary")
async def get_evaluation_summary() -> Dict[str, Any]:
    """Retrieve quick benchmark summary."""
    full_eval = run_comprehensive_evaluation()
    return {
        "macro_f1": full_eval["ocr_metrics"]["macro_f1"],
        "average_cer": full_eval["ocr_metrics"]["average_cer"],
        "average_wer": full_eval["ocr_metrics"]["average_wer"],
        "anomaly_precision": full_eval["anomaly_metrics"]["precision"],
        "anomaly_recall": full_eval["anomaly_metrics"]["recall"],
        "anomaly_f1": full_eval["anomaly_metrics"]["f1_score"],
        "roc_auc": full_eval["anomaly_metrics"]["roc_auc"],
        "latency_per_doc_ms": full_eval["performance_metrics"]["avg_processing_time_per_doc_ms"],
    }
