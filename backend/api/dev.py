"""
Dev router — seed endpoint for demo data.
Only for development; should be removed or gated in production.
"""

import json
import random
import uuid
from datetime import datetime, timedelta, timezone

from fastapi import APIRouter, Depends
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select, delete

from core.database import get_db
from core.security import get_password_hash
from models.invoice import Invoice
from models.transaction import Transaction
from models.user import User
from services.ai_service import analyze_transaction, categorize_expense

router = APIRouter(prefix="/dev", tags=["Dev"])

_VENDORS = [
    ("Acme Corp", "123 Main St, Springfield, IL 62701", "Professional Services"),
    ("AWS", "410 Terry Ave N, Seattle, WA 98109", "Cloud Services"),
    ("Adobe Inc", "345 Park Ave, San Jose, CA 95110", "Software"),
    ("Office Depot", "789 Retail Blvd, Chicago, IL 60601", "Office Supplies"),
    ("FedEx Corp", "942 S Shady Grove Rd, Memphis, TN 38120", "Shipping"),
    ("Zoom Video", "55 Almaden Blvd, San Jose, CA 95113", "Software"),
    ("Slack Technologies", "500 Howard St, San Francisco, CA 94105", "Software"),
    ("WeWork", "575 Lexington Ave, New York, NY 10022", "Utilities"),
    ("Google Workspace", "1600 Amphitheatre Pkwy, Mountain View, CA 94043", "Software"),
    ("Shopify Inc", "150 Elgin St, Ottawa, ON K2P 1L4, Canada", "Software"),
]


def _make_line_items(total: float):
    items = [{"description": "Service Fee", "quantity": 1.0, "unit_price": round(total * 0.9, 2), "total": round(total * 0.9, 2)}]
    return items


def _rand_date(days_ago_max=180) -> str:
    d = datetime.now() - timedelta(days=random.randint(1, days_ago_max))
    return d.strftime("%Y-%m-%d")


@router.get("/seed")
async def seed_demo_data(db: AsyncSession = Depends(get_db)):
    """Create demo user, 15 invoices, and 30 transactions."""

    # --- Create / fetch demo user ---
    result = await db.execute(select(User).where(User.email == "demo@example.com"))
    user = result.scalar_one_or_none()

    if not user:
        user = User(
            id=str(uuid.uuid4()),
            email="demo@example.com",
            hashed_password=get_password_hash("demo123"),
            full_name="Demo User",
            company_name="Demo Company LLC",
            subscription_plan="pro",
        )
        db.add(user)
        await db.flush()

    # Clear existing demo data for idempotency
    await db.execute(delete(Transaction).where(Transaction.user_id == user.id))
    await db.execute(delete(Invoice).where(Invoice.user_id == user.id))
    await db.flush()

    # --- Create 15 invoices ---
    invoices_created = []
    base_amounts = [1200.0, 850.0, 3400.0, 220.0, 975.0, 15000.0, 430.0, 1800.0, 650.0, 2200.0]

    for i in range(15):
        vendor_name, vendor_address, category = _VENDORS[i % len(_VENDORS)]
        inv_date = _rand_date(180)
        due_date = (datetime.strptime(inv_date, "%Y-%m-%d") + timedelta(days=30)).strftime("%Y-%m-%d")

        # Invoices 6+7 will be duplicates of invoice 0
        is_dup = i in (6, 7)
        base_amount = base_amounts[i % len(base_amounts)]
        # Invoice 13 has an anomalously large amount
        if i == 13:
            base_amount = 95000.0
        # Invoice 14 has a round number anomaly
        if i == 14:
            base_amount = 5000.0

        tax = round(base_amount * 0.1, 2)
        subtotal = round(base_amount - tax, 2)

        anomaly_flags = []
        if i == 13:
            anomaly_flags.append({
                "type": "amount_anomaly", "severity": "high",
                "description": f"Invoice total ${base_amount:.2f} is statistically unusual.",
                "confidence": 0.92,
            })
        if i == 14:
            anomaly_flags.append({
                "type": "round_amount", "severity": "low",
                "description": f"Invoice total is a suspiciously round number: ${base_amount:.0f}",
                "confidence": 0.6,
            })
        if is_dup:
            anomaly_flags.append({
                "type": "duplicate_invoice", "severity": "high",
                "description": f"This invoice appears to be a duplicate.",
                "confidence": 0.9,
            })

        inv = Invoice(
            id=str(uuid.uuid4()),
            user_id=user.id,
            filename=f"invoice_{i+1:03d}.pdf",
            original_filename=f"Invoice_{vendor_name.replace(' ','_')}_{i+1}.pdf",
            file_path=f"uploads/invoice_{i+1:03d}.pdf",
            status="processed",
            invoice_number=f"INV-{2024_000 + i + 1}" if not is_dup else f"INV-{2024_001}",
            vendor_name=vendor_name if not is_dup else _VENDORS[0][0],
            vendor_address=vendor_address if not is_dup else _VENDORS[0][1],
            invoice_date=inv_date,
            due_date=due_date,
            subtotal=subtotal,
            tax_amount=tax,
            total_amount=base_amount,
            currency="USD",
            line_items=json.dumps(_make_line_items(base_amount)),
            ocr_confidence=round(random.uniform(0.75, 0.98), 3),
            is_duplicate=is_dup,
            duplicate_of=invoices_created[0].id if is_dup and invoices_created else None,
            anomaly_flags=json.dumps(anomaly_flags) if anomaly_flags else None,
            category=category if not is_dup else _VENDORS[0][2],
            created_at=datetime.now(timezone.utc) - timedelta(days=180 - i * 10),
            updated_at=datetime.now(timezone.utc),
        )
        db.add(inv)
        invoices_created.append(inv)

    await db.flush()

    # --- Create 30 transactions ---
    merchants = [
        ("Amazon Web Services", "Cloud Services", "card"),
        ("Starbucks", "Food & Dining", "card"),
        ("Office Depot", "Office Supplies", "card"),
        ("FedEx", "Shipping", "bank"),
        ("Zoom", "Software", "card"),
        ("WeWork", "Utilities", "bank"),
        ("Shopify", "Software", "card"),
        ("Delta Airlines", "Travel", "card"),
        ("Marriott Hotels", "Travel", "card"),
        ("Google Ads", "Marketing", "card"),
    ]
    base_txn_amounts = [299.0, 12.5, 85.0, 45.0, 149.9, 500.0, 79.0, 850.0, 220.0, 350.0]

    all_txn_dicts = []
    transactions_created = []

    for i in range(30):
        merchant, category, payment = merchants[i % len(merchants)]
        txn_date = _rand_date(90)
        amount = base_txn_amounts[i % len(base_txn_amounts)]

        # Transactions 25-29 have anomalies
        is_anomalous = i >= 25
        anomaly_flags = []
        if i == 25:
            amount = 12500.0  # large
            anomaly_flags.append({"type": "amount_anomaly", "severity": "high", "description": "Unusually large transaction.", "confidence": 0.9})
        if i == 26:
            # Weekend
            anomaly_flags.append({"type": "weekend_transaction", "severity": "low", "description": "Transaction on a weekend.", "confidence": 0.5})
        if i == 27:
            amount = 10000.0  # round
            anomaly_flags.append({"type": "round_amount", "severity": "low", "description": "Round number transaction: $10000", "confidence": 0.55})
        if i == 28:
            merchant = "New Unusual Vendor XYZ"
            anomaly_flags.append({"type": "new_merchant", "severity": "low", "description": "First transaction with this merchant.", "confidence": 0.65})
        if i == 29:
            amount = 8750.0
            anomaly_flags.append({"type": "amount_anomaly", "severity": "high", "description": "Unusually large transaction.", "confidence": 0.88})

        txn = Transaction(
            id=str(uuid.uuid4()),
            user_id=user.id,
            date=txn_date,
            description=f"Payment to {merchant}",
            amount=amount,
            category=category,
            merchant=merchant,
            payment_method=payment,
            is_anomalous=is_anomalous,
            anomaly_flags=json.dumps(anomaly_flags) if anomaly_flags else None,
            created_at=datetime.now(timezone.utc) - timedelta(days=90 - i * 2),
        )
        db.add(txn)
        transactions_created.append(txn)

    await db.commit()

    return {
        "message": "Demo data seeded successfully",
        "user": {"email": "demo@example.com", "password": "demo123"},
        "invoices_created": len(invoices_created),
        "transactions_created": len(transactions_created),
        "notes": {
            "duplicates": "Invoices 7 and 8 are duplicates of invoice 1",
            "invoice_anomalies": "Invoices 14 (large amount) and 15 (round number) have anomaly flags",
            "transaction_anomalies": "Transactions 26-30 have various anomaly flags",
        },
    }
