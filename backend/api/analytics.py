import json
from collections import defaultdict
from typing import Any, Dict, List

from fastapi import APIRouter, Depends
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select

from core.database import get_db
from core.security import get_current_user
from models.invoice import Invoice
from models.transaction import Transaction
from models.user import User
from services.ai_service import analyze_benfords_law

router = APIRouter(prefix="/analytics", tags=["Analytics"])


def _safe_json(val) -> list:
    if not val:
        return []
    if isinstance(val, list):
        return val
    try:
        return json.loads(val)
    except Exception:
        return []


@router.get("/dashboard")
async def dashboard(
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
) -> Dict[str, Any]:
    """Return aggregated dashboard metrics."""
    # --- Invoices ---
    inv_result = await db.execute(
        select(Invoice).where(
            Invoice.user_id == current_user.id,
            Invoice.status != "deleted",
        )
    )
    invoices = inv_result.scalars().all()

    total_invoices = len(invoices)
    total_amount = sum(inv.total_amount or 0 for inv in invoices)
    avg_invoice_amount = total_amount / total_invoices if total_invoices else 0.0
    duplicate_count = sum(1 for inv in invoices if inv.is_duplicate)
    anomaly_count_inv = sum(1 for inv in invoices if _safe_json(inv.anomaly_flags))

    # Category breakdown
    cat_map: Dict[str, Dict] = defaultdict(lambda: {"name": "", "count": 0, "amount": 0.0})
    for inv in invoices:
        cat = inv.category or "Uncategorized"
        cat_map[cat]["name"] = cat
        cat_map[cat]["count"] += 1
        cat_map[cat]["amount"] += inv.total_amount or 0

    # Monthly trend
    monthly: Dict[str, Dict] = defaultdict(lambda: {"month": "", "count": 0, "amount": 0.0})
    for inv in invoices:
        if inv.invoice_date:
            month = inv.invoice_date[:7]  # YYYY-MM
        elif inv.created_at:
            month = inv.created_at.strftime("%Y-%m")
        else:
            month = "Unknown"
        monthly[month]["month"] = month
        monthly[month]["count"] += 1
        monthly[month]["amount"] += inv.total_amount or 0

    # Top vendors
    vendor_map: Dict[str, Dict] = defaultdict(lambda: {"vendor": "", "count": 0, "amount": 0.0})
    for inv in invoices:
        vendor = inv.vendor_name or "Unknown"
        vendor_map[vendor]["vendor"] = vendor
        vendor_map[vendor]["count"] += 1
        vendor_map[vendor]["amount"] += inv.total_amount or 0
    top_vendors = sorted(vendor_map.values(), key=lambda x: x["amount"], reverse=True)[:10]

    # Recent anomalies (invoices)
    recent_anomalies = [
        {
            "id": inv.id,
            "type": "invoice",
            "vendor_name": inv.vendor_name,
            "total_amount": inv.total_amount,
            "flags": _safe_json(inv.anomaly_flags),
            "created_at": inv.created_at.isoformat() if inv.created_at else None,
        }
        for inv in invoices
        if _safe_json(inv.anomaly_flags)
    ][:10]

    # --- Transactions ---
    txn_result = await db.execute(
        select(Transaction).where(Transaction.user_id == current_user.id)
    )
    transactions = txn_result.scalars().all()
    anomaly_count_txn = sum(1 for t in transactions if t.is_anomalous)

    return {
        "total_invoices": total_invoices,
        "total_amount": round(total_amount, 2),
        "anomaly_count": anomaly_count_inv + anomaly_count_txn,
        "duplicate_count": duplicate_count,
        "avg_invoice_amount": round(avg_invoice_amount, 2),
        "total_transactions": len(transactions),
        "categories": list(cat_map.values()),
        "monthly_trend": sorted(monthly.values(), key=lambda x: x["month"]),
        "top_vendors": top_vendors,
        "recent_anomalies": recent_anomalies,
    }


@router.get("/anomaly-report")
async def anomaly_report(
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
) -> Dict[str, Any]:
    """Detailed breakdown of all anomaly types."""
    inv_result = await db.execute(
        select(Invoice).where(
            Invoice.user_id == current_user.id,
            Invoice.status != "deleted",
        )
    )
    invoices = inv_result.scalars().all()

    txn_result = await db.execute(
        select(Transaction).where(Transaction.user_id == current_user.id)
    )
    transactions = txn_result.scalars().all()

    # Aggregate anomaly types across invoices
    inv_type_map: Dict[str, int] = defaultdict(int)
    anomalous_invoices = []
    for inv in invoices:
        flags = _safe_json(inv.anomaly_flags)
        if flags:
            for flag in flags:
                inv_type_map[flag.get("type", "unknown")] += 1
            anomalous_invoices.append(
                {
                    "id": inv.id,
                    "vendor_name": inv.vendor_name,
                    "invoice_number": inv.invoice_number,
                    "total_amount": inv.total_amount,
                    "flags": flags,
                    "created_at": inv.created_at.isoformat() if inv.created_at else None,
                }
            )

    # Aggregate anomaly types across transactions
    txn_type_map: Dict[str, int] = defaultdict(int)
    anomalous_transactions = []
    for txn in transactions:
        flags = _safe_json(txn.anomaly_flags)
        if flags:
            for flag in flags:
                txn_type_map[flag.get("type", "unknown")] += 1
            anomalous_transactions.append(
                {
                    "id": txn.id,
                    "description": txn.description,
                    "amount": txn.amount,
                    "date": txn.date,
                    "flags": flags,
                }
            )

    return {
        "invoice_anomaly_summary": {
            "total_anomalous": len(anomalous_invoices),
            "by_type": dict(inv_type_map),
            "anomalous_invoices": anomalous_invoices,
        },
        "transaction_anomaly_summary": {
            "total_anomalous": len(anomalous_transactions),
            "by_type": dict(txn_type_map),
            "anomalous_transactions": anomalous_transactions,
        },
        "duplicate_invoices": [
            {
                "id": inv.id,
                "vendor_name": inv.vendor_name,
                "invoice_number": inv.invoice_number,
                "total_amount": inv.total_amount,
                "duplicate_of": inv.duplicate_of,
            }
            for inv in invoices
            if inv.is_duplicate
        ],
    }


@router.get("/benford")
async def benford_analysis(
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
) -> Dict[str, Any]:
    """Examine invoice and transaction distributions against Benford's Law for fraud detection."""
    inv_result = await db.execute(
        select(Invoice.total_amount).where(
            Invoice.user_id == current_user.id,
            Invoice.status != "deleted",
        )
    )
    inv_amounts = [a for (a,) in inv_result.all() if a]

    txn_result = await db.execute(
        select(Transaction.amount).where(Transaction.user_id == current_user.id)
    )
    txn_amounts = [a for (a,) in txn_result.all() if a]

    all_amounts = inv_amounts + txn_amounts
    return analyze_benfords_law(all_amounts)
