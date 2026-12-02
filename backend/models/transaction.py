import uuid
from datetime import datetime, timezone

from sqlalchemy import Boolean, Column, DateTime, Float, ForeignKey, String, Text
from sqlalchemy.orm import relationship

from core.database import Base


class Transaction(Base):
    __tablename__ = "transactions"

    id: str = Column(String, primary_key=True, default=lambda: str(uuid.uuid4()), index=True)
    user_id: str = Column(String, ForeignKey("users.id"), nullable=False, index=True)

    # Transaction data
    date: str = Column(String, nullable=False)           # ISO date string
    description: str = Column(String, nullable=False)
    amount: float = Column(Float, nullable=False)
    category: str = Column(String, nullable=True)
    merchant: str = Column(String, nullable=True)
    payment_method: str = Column(String, nullable=True)  # card / bank / cash / other

    # Anomaly info
    is_anomalous: bool = Column(Boolean, default=False, nullable=False)
    anomaly_flags: str = Column(Text, nullable=True)     # JSON string

    # Optional link to an invoice
    invoice_id: str = Column(String, ForeignKey("invoices.id"), nullable=True)

    created_at: datetime = Column(
        DateTime(timezone=True),
        default=lambda: datetime.now(timezone.utc),
        nullable=False,
    )

    # Relationships
    user = relationship("User", back_populates="transactions")
    invoice = relationship("Invoice", back_populates="transactions")
