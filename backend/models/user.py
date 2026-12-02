import uuid
from datetime import datetime, timezone

from sqlalchemy import Boolean, Column, DateTime, String
from sqlalchemy.orm import relationship

from core.database import Base


class User(Base):
    __tablename__ = "users"

    id: str = Column(String, primary_key=True, default=lambda: str(uuid.uuid4()), index=True)
    email: str = Column(String, unique=True, index=True, nullable=False)
    hashed_password: str = Column(String, nullable=False)
    full_name: str = Column(String, nullable=True)
    company_name: str = Column(String, nullable=True)
    is_active: bool = Column(Boolean, default=True, nullable=False)
    subscription_plan: str = Column(String, default="free", nullable=False)  # free / starter / pro
    created_at: datetime = Column(
        DateTime(timezone=True),
        default=lambda: datetime.now(timezone.utc),
        nullable=False,
    )

    # Relationships
    invoices = relationship("Invoice", back_populates="user", lazy="select")
    transactions = relationship("Transaction", back_populates="user", lazy="select")
