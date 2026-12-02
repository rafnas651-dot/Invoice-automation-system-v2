import json
from datetime import datetime
from typing import Any, Dict, List, Optional

from pydantic import BaseModel, field_validator


class TransactionCreate(BaseModel):
    date: str  # ISO date string YYYY-MM-DD
    description: str
    amount: float
    category: Optional[str] = None
    merchant: Optional[str] = None
    payment_method: Optional[str] = None
    invoice_id: Optional[str] = None


class TransactionUpdate(BaseModel):
    date: Optional[str] = None
    description: Optional[str] = None
    amount: Optional[float] = None
    category: Optional[str] = None
    merchant: Optional[str] = None
    payment_method: Optional[str] = None
    invoice_id: Optional[str] = None


class TransactionResponse(BaseModel):
    id: str
    user_id: str
    date: str
    description: str
    amount: float
    category: Optional[str] = None
    merchant: Optional[str] = None
    payment_method: Optional[str] = None
    is_anomalous: bool = False
    anomaly_flags: Optional[List[Dict[str, Any]]] = None
    invoice_id: Optional[str] = None
    created_at: datetime

    model_config = {"from_attributes": True}

    @field_validator("anomaly_flags", mode="before")
    @classmethod
    def parse_anomaly_flags(cls, v):
        if isinstance(v, str):
            try:
                return json.loads(v)
            except Exception:
                return []
        return v


class AnalyzeBatchRequest(BaseModel):
    transaction_ids: List[str]
