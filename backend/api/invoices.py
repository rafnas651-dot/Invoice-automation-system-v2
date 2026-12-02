import json
import os
import uuid
from typing import List, Optional

import aiofiles
from fastapi import APIRouter, Depends, File, HTTPException, Query, UploadFile, status, BackgroundTasks
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select

from core.config import settings
from core.database import get_db
from core.security import get_current_user
from models.invoice import Invoice
from models.user import User
from schemas.invoice import DuplicateGroup, InvoiceResponse
from services.invoice_service import process_invoice

router = APIRouter(prefix="/invoices", tags=["Invoices"])


async def _save_upload(file: UploadFile, upload_dir: str) -> tuple[str, str]:
    """Save uploaded file to disk and return (stored_filename, file_path)."""
    os.makedirs(upload_dir, exist_ok=True)
    ext = os.path.splitext(file.filename or "file")[1] or ".bin"
    stored_name = f"{uuid.uuid4()}{ext}"
    file_path = os.path.join(upload_dir, stored_name)
    async with aiofiles.open(file_path, "wb") as out:
        content = await file.read()
        await out.write(content)
    return stored_name, file_path, content


@router.post("/upload", response_model=InvoiceResponse, status_code=status.HTTP_201_CREATED)
async def upload_invoice(
    file: UploadFile = File(...),
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """Upload a file, run OCR + AI analysis, and persist the invoice."""
    if file.content_type not in (
        "application/pdf",
        "image/png",
        "image/jpeg",
        "image/jpg",
        "image/tiff",
    ):
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
            detail="Unsupported file type. Upload a PDF or image.",
        )

    # Read file content (limit size)
    content = await file.read()
    if len(content) > settings.MAX_FILE_SIZE:
        raise HTTPException(
            status_code=status.HTTP_413_REQUEST_ENTITY_TOO_LARGE,
            detail=f"File too large. Maximum size is {settings.MAX_FILE_SIZE} bytes.",
        )

    # Save to disk
    upload_dir = settings.UPLOAD_DIR
    os.makedirs(upload_dir, exist_ok=True)
    ext = os.path.splitext(file.filename or "file")[1] or ".bin"
    stored_name = f"{uuid.uuid4()}{ext}"
    file_path = os.path.join(upload_dir, stored_name)
    async with aiofiles.open(file_path, "wb") as out:
        await out.write(content)

    # Process through OCR + AI
    invoice = await process_invoice(
        file_bytes=content,
        filename=stored_name,
        original_filename=file.filename or stored_name,
        file_path=file_path,
        user_id=current_user.id,
        db=db,
    )

    return InvoiceResponse.model_validate(invoice)


@router.get("/", response_model=List[InvoiceResponse])
async def list_invoices(
    skip: int = Query(0, ge=0),
    limit: int = Query(20, ge=1, le=200),
    status_filter: Optional[str] = Query(None, alias="status"),
    category: Optional[str] = Query(None),
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """List invoices for the current user with optional filters."""
    query = select(Invoice).where(
        Invoice.user_id == current_user.id,
        Invoice.status != "deleted",
    )
    if status_filter:
        query = query.where(Invoice.status == status_filter)
    if category:
        query = query.where(Invoice.category == category)

    query = query.order_by(Invoice.created_at.desc()).offset(skip).limit(limit)
    result = await db.execute(query)
    invoices = result.scalars().all()
    return [InvoiceResponse.model_validate(inv) for inv in invoices]


@router.get("/duplicates", response_model=List[DuplicateGroup])
async def list_duplicate_groups(
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """Return groups of duplicate invoices."""
    result = await db.execute(
        select(Invoice).where(
            Invoice.user_id == current_user.id,
            Invoice.is_duplicate == True,  # noqa: E712
            Invoice.status != "deleted",
        )
    )
    duplicates = result.scalars().all()

    # Group by duplicate_of (the original)
    groups: dict[str, list] = {}
    for inv in duplicates:
        original_id = inv.duplicate_of or inv.id
        groups.setdefault(original_id, []).append(inv.id)

    # Fetch originals
    output = []
    for original_id, dup_ids in groups.items():
        orig_result = await db.execute(select(Invoice).where(Invoice.id == original_id))
        orig = orig_result.scalar_one_or_none()
        output.append(
            DuplicateGroup(
                original_id=original_id,
                duplicate_ids=dup_ids,
                vendor_name=orig.vendor_name if orig else None,
                invoice_number=orig.invoice_number if orig else None,
                total_amount=orig.total_amount if orig else None,
            )
        )
    return output


@router.get("/{invoice_id}", response_model=InvoiceResponse)
async def get_invoice(
    invoice_id: str,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """Retrieve a single invoice by ID."""
    result = await db.execute(
        select(Invoice).where(
            Invoice.id == invoice_id,
            Invoice.user_id == current_user.id,
            Invoice.status != "deleted",
        )
    )
    invoice = result.scalar_one_or_none()
    if not invoice:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Invoice not found")
    return InvoiceResponse.model_validate(invoice)


@router.delete("/{invoice_id}", status_code=status.HTTP_204_NO_CONTENT)
async def delete_invoice(
    invoice_id: str,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """Soft-delete an invoice by setting status=deleted."""
    result = await db.execute(
        select(Invoice).where(
            Invoice.id == invoice_id,
            Invoice.user_id == current_user.id,
        )
    )
    invoice = result.scalar_one_or_none()
    if not invoice:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Invoice not found")

    invoice.status = "deleted"
    await db.commit()


@router.post("/{invoice_id}/reprocess", response_model=InvoiceResponse)
async def reprocess_invoice(
    invoice_id: str,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """Re-run OCR + AI analysis on an existing invoice."""
    result = await db.execute(
        select(Invoice).where(
            Invoice.id == invoice_id,
            Invoice.user_id == current_user.id,
            Invoice.status != "deleted",
        )
    )
    invoice = result.scalar_one_or_none()
    if not invoice:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Invoice not found")

    if not invoice.file_path or not os.path.exists(invoice.file_path):
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
            detail="Original file not available for reprocessing",
        )

    async with aiofiles.open(invoice.file_path, "rb") as f:
        content = await f.read()

    updated_invoice = await process_invoice(
        file_bytes=content,
        filename=invoice.filename,
        original_filename=invoice.original_filename,
        file_path=invoice.file_path,
        user_id=current_user.id,
        db=db,
        existing_invoice=invoice,
    )

    return InvoiceResponse.model_validate(updated_invoice)
