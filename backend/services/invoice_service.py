"""
Invoice Service — orchestrates OCR extraction + AI analysis and persists results.
"""

import json
import uuid
from datetime import datetime, timezone
from typing import Optional

from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select

from models.invoice import Invoice
from services.ocr_service import extract_invoice_data
from services.ai_service import (
    analyze_invoice,
    categorize_expense,
    detect_duplicates,
)


async def process_invoice(
    file_bytes: bytes,
    filename: str,
    original_filename: str,
    file_path: str,
    user_id: str,
    db: AsyncSession,
    existing_invoice: Optional[Invoice] = None,
) -> Invoice:
    """
    Full pipeline: OCR → duplicate detection → anomaly analysis → persist.

    If *existing_invoice* is supplied the same record is updated in-place
    (reprocess flow); otherwise a new Invoice row is created.
    """
    # --- Step 1: OCR extraction ---
    ocr_data = await extract_invoice_data(file_bytes, filename)

    # --- Step 2: Determine category ---
    category = categorize_expense(
        description=" ".join(
            item.get("description", "") for item in (ocr_data.get("line_items") or [])
        ),
        vendor=ocr_data.get("vendor_name"),
    )

    # --- Step 3: Load all user invoices for duplicate + anomaly context ---
    result = await db.execute(
        select(Invoice).where(
            Invoice.user_id == user_id,
            Invoice.status != "deleted",
        )
    )
    all_invoices = result.scalars().all()

    # Determine the invoice record we are working with
    if existing_invoice:
        invoice = existing_invoice
        invoice_id = invoice.id
    else:
        invoice_id = str(uuid.uuid4())
        invoice = Invoice(
            id=invoice_id,
            user_id=user_id,
            filename=filename,
            original_filename=original_filename,
            file_path=file_path,
            status="processing",
        )
        db.add(invoice)
        await db.flush()  # populate id in DB

    # --- Step 4: Duplicate detection ---
    all_invoice_dicts = [
        {
            "id": inv.id,
            "invoice_number": inv.invoice_number,
            "vendor_name": inv.vendor_name,
            "total_amount": inv.total_amount,
            "invoice_date": inv.invoice_date,
        }
        for inv in all_invoices
        if inv.id != invoice_id  # don't compare against itself
    ]
    # Add the current invoice (with OCR data) for comparison
    current_dict = {
        "id": invoice_id,
        "invoice_number": ocr_data.get("invoice_number"),
        "vendor_name": ocr_data.get("vendor_name"),
        "total_amount": ocr_data.get("total_amount"),
        "invoice_date": ocr_data.get("invoice_date"),
    }
    comparison_list = all_invoice_dicts + [current_dict]

    dup_results = detect_duplicates(comparison_list)
    is_duplicate = False
    duplicate_of: Optional[str] = None
    for dup_id, orig_id, score in dup_results:
        if dup_id == invoice_id:
            is_duplicate = True
            duplicate_of = orig_id
            break

    # --- Step 5: Anomaly analysis ---
    full_dict = {**current_dict, "subtotal": ocr_data.get("subtotal"), "tax_amount": ocr_data.get("tax_amount")}
    anomaly_flags = analyze_invoice(full_dict, comparison_list)

    if is_duplicate:
        anomaly_flags.append(
            {
                "type": "duplicate_invoice",
                "severity": "high",
                "description": f"This invoice appears to be a duplicate of {duplicate_of}.",
                "confidence": 0.9,
            }
        )

    # --- Step 6: Persist all extracted data ---
    invoice.filename = filename
    invoice.original_filename = original_filename
    invoice.file_path = file_path
    invoice.status = "processed"
    invoice.invoice_number = ocr_data.get("invoice_number")
    invoice.vendor_name = ocr_data.get("vendor_name")
    invoice.vendor_address = ocr_data.get("vendor_address")
    invoice.invoice_date = ocr_data.get("invoice_date")
    invoice.due_date = ocr_data.get("due_date")
    invoice.subtotal = ocr_data.get("subtotal")
    invoice.tax_amount = ocr_data.get("tax_amount")
    invoice.total_amount = ocr_data.get("total_amount")
    invoice.currency = ocr_data.get("currency", "USD")
    invoice.line_items = json.dumps(ocr_data.get("line_items") or [])
    invoice.ocr_confidence = ocr_data.get("ocr_confidence")
    invoice.is_duplicate = is_duplicate
    invoice.duplicate_of = duplicate_of
    invoice.anomaly_flags = json.dumps(anomaly_flags) if anomaly_flags else None
    invoice.category = category
    invoice.updated_at = datetime.now(timezone.utc)

    await db.commit()
    await db.refresh(invoice)
    return invoice
