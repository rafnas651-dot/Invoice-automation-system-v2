import json
from datetime import datetime
from typing import Any, Dict, List, Optional

from pydantic import BaseModel, field_validator


class LineItem(BaseModel):
    description: str
    quantity: float = 1.0
    unit_price: float
    total: float


class AnomalyFlag(BaseModel):
    type: str
    severity: str  # low / medium / high
    description: str
    confidence: float


class InvoiceResponse(BaseModel):
    id: str
    user_id: str
    filename: str
    original_filename: str
    file_path: Optional[str] = None
    status: str
    invoice_number: Optional[str] = None
    vendor_name: Optional[str] = None
    vendor_address: Optional[str] = None
    invoice_date: Optional[str] = None
    due_date: Optional[str] = None
    subtotal: Optional[float] = None
    tax_amount: Optional[float] = None
    total_amount: Optional[float] = None
    currency: str = "USD"
    line_items: Optional[List[Dict[str, Any]]] = None
    ocr_confidence: Optional[float] = None
    is_duplicate: bool = False
    duplicate_of: Optional[str] = None
    anomaly_flags: Optional[List[Dict[str, Any]]] = None
    category: Optional[str] = None
    notes: Optional[str] = None
    created_at: datetime
    updated_at: datetime

    model_config = {"from_attributes": True}

    @field_validator("line_items", mode="before")
    @classmethod
    def parse_line_items(cls, v):
        if isinstance(v, str):
            try:
                return json.loads(v)
            except Exception:
                return []
        return v

    @field_validator("anomaly_flags", mode="before")
    @classmethod
    def parse_anomaly_flags(cls, v):
        if isinstance(v, str):
            try:
                return json.loads(v)
            except Exception:
                return []
        return v


class InvoiceUpdate(BaseModel):
    invoice_number: Optional[str] = None
    vendor_name: Optional[str] = None
    vendor_address: Optional[str] = None
    invoice_date: Optional[str] = None
    due_date: Optional[str] = None
    subtotal: Optional[float] = None
    tax_amount: Optional[float] = None
    total_amount: Optional[float] = None
    currency: Optional[str] = None
    category: Optional[str] = None
    notes: Optional[str] = None


class DuplicateGroup(BaseModel):
    original_id: str
    duplicate_ids: List[str]
    vendor_name: Optional[str]
    invoice_number: Optional[str]
    total_amount: Optional[float]
