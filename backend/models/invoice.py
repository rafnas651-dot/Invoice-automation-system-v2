import uuid
from datetime import datetime, timezone

from sqlalchemy import Boolean, Column, DateTime, Float, ForeignKey, String, Text
from sqlalchemy.orm import relationship

from core.database import Base


class Invoice(Base):
    __tablename__ = "invoices"

    id: str = Column(String, primary_key=True, default=lambda: str(uuid.uuid4()), index=True)
    user_id: str = Column(String, ForeignKey("users.id"), nullable=False, index=True)

    # File metadata
    filename: str = Column(String, nullable=False)
    original_filename: str = Column(String, nullable=False)
    file_path: str = Column(String, nullable=True)

    # Processing status: pending / processing / processed / error / deleted
    status: str = Column(String, default="pending", nullable=False)

    # Extracted fields
    invoice_number: str = Column(String, nullable=True)
    vendor_name: str = Column(String, nullable=True)
    vendor_address: str = Column(String, nullable=True)
    invoice_date: str = Column(String, nullable=True)   # ISO date string
    due_date: str = Column(String, nullable=True)        # ISO date string
    subtotal: float = Column(Float, nullable=True)
    tax_amount: float = Column(Float, nullable=True)
    total_amount: float = Column(Float, nullable=True)
    currency: str = Column(String, default="USD", nullable=False)
    line_items: str = Column(Text, nullable=True)        # JSON string

    # AI analysis
    ocr_confidence: float = Column(Float, nullable=True)
    is_duplicate: bool = Column(Boolean, default=False, nullable=False)
    duplicate_of: str = Column(String, nullable=True)    # invoice id
    anomaly_flags: str = Column(Text, nullable=True)     # JSON string
    category: str = Column(String, nullable=True)
    notes: str = Column(Text, nullable=True)

    # Timestamps
    created_at: datetime = Column(
        DateTime(timezone=True),
        default=lambda: datetime.now(timezone.utc),
        nullable=False,
    )
    updated_at: datetime = Column(
        DateTime(timezone=True),
        default=lambda: datetime.now(timezone.utc),
        onupdate=lambda: datetime.now(timezone.utc),
        nullable=False,
    )

    # Relationships
    user = relationship("User", back_populates="invoices")
    transactions = relationship("Transaction", back_populates="invoice", lazy="select")
