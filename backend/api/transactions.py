import json
import uuid
from typing import List, Optional

from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select

from core.database import get_db
from core.security import get_current_user
from models.transaction import Transaction
from models.user import User
from schemas.transaction import (
    AnalyzeBatchRequest,
    TransactionCreate,
    TransactionResponse,
    TransactionUpdate,
)
from services.ai_service import analyze_transaction

router = APIRouter(prefix="/transactions", tags=["Transactions"])


@router.post("/", response_model=TransactionResponse, status_code=status.HTTP_201_CREATED)
async def create_transaction(
    payload: TransactionCreate,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """Create a new transaction and immediately run anomaly analysis."""
    # Fetch existing transactions for this user to compare against
    result = await db.execute(
        select(Transaction).where(Transaction.user_id == current_user.id)
    )
    all_txns = result.scalars().all()
    all_txn_dicts = [
        {
            "id": t.id,
            "amount": t.amount,
            "date": t.date,
            "merchant": t.merchant,
            "description": t.description,
        }
        for t in all_txns
    ]

    new_txn_dict = {
        "id": str(uuid.uuid4()),
        "amount": payload.amount,
        "date": payload.date,
        "merchant": payload.merchant,
        "description": payload.description,
    }

    flags = analyze_transaction(new_txn_dict, all_txn_dicts)
    is_anomalous = len(flags) > 0

    txn = Transaction(
        id=new_txn_dict["id"],
        user_id=current_user.id,
        date=payload.date,
        description=payload.description,
        amount=payload.amount,
        category=payload.category,
        merchant=payload.merchant,
        payment_method=payload.payment_method,
        invoice_id=payload.invoice_id,
        is_anomalous=is_anomalous,
        anomaly_flags=json.dumps(flags) if flags else None,
    )
    db.add(txn)
    await db.commit()
    await db.refresh(txn)
    return TransactionResponse.model_validate(txn)


@router.get("/anomalies", response_model=List[TransactionResponse])
async def list_anomalies(
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """Return only anomalous transactions."""
    result = await db.execute(
        select(Transaction).where(
            Transaction.user_id == current_user.id,
            Transaction.is_anomalous == True,  # noqa: E712
        ).order_by(Transaction.created_at.desc())
    )
    return [TransactionResponse.model_validate(t) for t in result.scalars().all()]


@router.post("/analyze", response_model=List[TransactionResponse])
async def analyze_batch(
    payload: AnalyzeBatchRequest,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """Re-analyze a batch of transactions for anomalies and persist results."""
    result = await db.execute(
        select(Transaction).where(
            Transaction.user_id == current_user.id,
            Transaction.id.in_(payload.transaction_ids),
        )
    )
    txns = result.scalars().all()

    # Gather all user transactions as baseline
    all_result = await db.execute(
        select(Transaction).where(Transaction.user_id == current_user.id)
    )
    all_txn_dicts = [
        {
            "id": t.id,
            "amount": t.amount,
            "date": t.date,
            "merchant": t.merchant,
            "description": t.description,
        }
        for t in all_result.scalars().all()
    ]

    updated = []
    for txn in txns:
        txn_dict = {
            "id": txn.id,
            "amount": txn.amount,
            "date": txn.date,
            "merchant": txn.merchant,
            "description": txn.description,
        }
        flags = analyze_transaction(txn_dict, all_txn_dicts)
        txn.is_anomalous = len(flags) > 0
        txn.anomaly_flags = json.dumps(flags) if flags else None
        updated.append(txn)

    await db.commit()
    for txn in updated:
        await db.refresh(txn)

    return [TransactionResponse.model_validate(t) for t in updated]


@router.get("/", response_model=List[TransactionResponse])
async def list_transactions(
    skip: int = Query(0, ge=0),
    limit: int = Query(50, ge=1, le=500),
    date_from: Optional[str] = Query(None),
    date_to: Optional[str] = Query(None),
    category: Optional[str] = Query(None),
    min_amount: Optional[float] = Query(None),
    max_amount: Optional[float] = Query(None),
    is_anomalous: Optional[bool] = Query(None),
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """List transactions with optional filters."""
    query = select(Transaction).where(Transaction.user_id == current_user.id)

    if date_from:
        query = query.where(Transaction.date >= date_from)
    if date_to:
        query = query.where(Transaction.date <= date_to)
    if category:
        query = query.where(Transaction.category == category)
    if min_amount is not None:
        query = query.where(Transaction.amount >= min_amount)
    if max_amount is not None:
        query = query.where(Transaction.amount <= max_amount)
    if is_anomalous is not None:
        query = query.where(Transaction.is_anomalous == is_anomalous)

    query = query.order_by(Transaction.date.desc()).offset(skip).limit(limit)
    result = await db.execute(query)
    return [TransactionResponse.model_validate(t) for t in result.scalars().all()]


@router.get("/{transaction_id}", response_model=TransactionResponse)
async def get_transaction(
    transaction_id: str,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    result = await db.execute(
        select(Transaction).where(
            Transaction.id == transaction_id,
            Transaction.user_id == current_user.id,
        )
    )
    txn = result.scalar_one_or_none()
    if not txn:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Transaction not found")
    return TransactionResponse.model_validate(txn)


@router.put("/{transaction_id}", response_model=TransactionResponse)
async def update_transaction(
    transaction_id: str,
    payload: TransactionUpdate,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    result = await db.execute(
        select(Transaction).where(
            Transaction.id == transaction_id,
            Transaction.user_id == current_user.id,
        )
    )
    txn = result.scalar_one_or_none()
    if not txn:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Transaction not found")

    update_data = payload.model_dump(exclude_unset=True)
    for field, value in update_data.items():
        setattr(txn, field, value)

    await db.commit()
    await db.refresh(txn)
    return TransactionResponse.model_validate(txn)


@router.delete("/{transaction_id}", status_code=status.HTTP_204_NO_CONTENT)
async def delete_transaction(
    transaction_id: str,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    result = await db.execute(
        select(Transaction).where(
            Transaction.id == transaction_id,
            Transaction.user_id == current_user.id,
        )
    )
    txn = result.scalar_one_or_none()
    if not txn:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Transaction not found")

    await db.delete(txn)
    await db.commit()
