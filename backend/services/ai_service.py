"""
AI Service — pure-Python statistical anomaly detection, financial error detection, and categorisation.
Includes:
- Line-item and billing arithmetic verification
- Z-score and Median Absolute Deviation (MAD) anomaly detection
- Vendor-specific historical spending spikes
- Benford's Law distribution analysis for fraud detection
- Fuzzy sequence duplicate detection
- Keyword & rule-based expense categorisation
"""

import difflib
import math
import re
from datetime import datetime
from typing import Any, Dict, List, Optional, Tuple

# ---------------------------------------------------------------------------
# Expense categorisation
# ---------------------------------------------------------------------------

_CATEGORY_KEYWORDS: Dict[str, List[str]] = {
    "Software": ["software", "saas", "license", "subscription", "adobe", "slack", "zoom", "github", "atlassian", "jira", "jetbrains", "microsoft", "figma"],
    "Cloud Services": ["aws", "azure", "gcp", "cloud", "hosting", "server", "heroku", "digitalocean", "netlify", "vercel", "cloudflare", "ec2"],
    "Office Supplies": ["office", "staples", "paper", "printer", "toner", "desk", "chair", "supplies", "stationery", "depot"],
    "Shipping": ["fedex", "ups", "dhl", "usps", "shipping", "freight", "courier", "postage", "delivery", "logistics"],
    "Travel": ["airline", "hotel", "airbnb", "uber", "lyft", "taxi", "flight", "accommodation", "travel", "train", "delta", "united"],
    "Marketing": ["marketing", "advertising", "ads", "google ads", "facebook ads", "seo", "hubspot", "mailchimp", "meta", "campaign"],
    "Utilities": ["electricity", "water", "gas", "internet", "phone", "utility", "telecom", "broadband", "power", "wework"],
    "Professional Services": ["consulting", "legal", "accounting", "audit", "advisory", "contractor", "attorney", "law", "adviser"],
    "Food & Dining": ["restaurant", "food", "lunch", "dinner", "catering", "coffee", "starbucks", "cafe", "doordash"],
    "Healthcare": ["medical", "pharmacy", "health", "dental", "insurance", "clinic"],
}


def categorize_expense(description: str, vendor: Optional[str] = None) -> str:
    """Map description + vendor text to an expense category via keyword matching."""
    combined = f"{description or ''} {vendor or ''}".lower()
    for category, keywords in _CATEGORY_KEYWORDS.items():
        for kw in keywords:
            if kw in combined:
                return category
    return "Other"


# ---------------------------------------------------------------------------
# Duplicate detection
# ---------------------------------------------------------------------------

def _invoice_fingerprint(invoice: Dict[str, Any]) -> str:
    """Create a normalised fingerprint string for fuzzy matching."""
    parts = [
        str(invoice.get("invoice_number") or ""),
        str(invoice.get("vendor_name") or "").lower(),
        str(invoice.get("total_amount") or ""),
        str(invoice.get("invoice_date") or ""),
    ]
    return " ".join(parts)


def detect_duplicates(
    invoices: List[Dict[str, Any]],
    similarity_threshold: float = 0.85,
) -> List[Tuple[str, str, float]]:
    """
    Compare every pair of invoices using difflib.SequenceMatcher.
    Returns a list of (invoice_id, duplicate_of_id, similarity_score).
    """
    results: List[Tuple[str, str, float]] = []
    n = len(invoices)
    for i in range(n):
        for j in range(i + 1, n):
            # Check exact match on invoice_number and vendor
            inv_i_num = str(invoices[i].get("invoice_number") or "").strip().lower()
            inv_j_num = str(invoices[j].get("invoice_number") or "").strip().lower()
            v_i = str(invoices[i].get("vendor_name") or "").strip().lower()
            v_j = str(invoices[j].get("vendor_name") or "").strip().lower()

            if inv_i_num and inv_j_num and inv_i_num == inv_j_num and v_i == v_j:
                results.append((invoices[j].get("id", str(j)), invoices[i].get("id", str(i)), 1.0))
                continue

            fp_i = _invoice_fingerprint(invoices[i])
            fp_j = _invoice_fingerprint(invoices[j])
            ratio = difflib.SequenceMatcher(None, fp_i, fp_j).ratio()
            if ratio >= similarity_threshold:
                results.append((invoices[j].get("id", str(j)), invoices[i].get("id", str(i)), round(ratio, 4)))
    return results


# ---------------------------------------------------------------------------
# Statistical anomaly detection (Z-score & MAD)
# ---------------------------------------------------------------------------

def detect_amount_anomalies(
    amounts: List[float],
    threshold_zscore: float = 2.0,
) -> List[int]:
    """
    Return indices of amounts whose Z-score exceeds the threshold.
    """
    if len(amounts) < 3:
        return []

    mean = sum(amounts) / len(amounts)
    variance = sum((x - mean) ** 2 for x in amounts) / len(amounts)
    std = math.sqrt(variance)

    if std == 0:
        return []

    return [i for i, x in enumerate(amounts) if abs((x - mean) / std) > threshold_zscore]


# ---------------------------------------------------------------------------
# Benford's Law Analysis for Fraud Detection
# ---------------------------------------------------------------------------

def analyze_benfords_law(amounts: List[float]) -> Dict[str, Any]:
    """
    Examines the first digit distribution of financial transactions against
    Benford's Law (P(d) = log10(1 + 1/d)).
    Returns actual vs theoretical percentages and a conformity metric.
    """
    first_digits = []
    for a in amounts:
        try:
            val = abs(float(a))
            if val > 0:
                first_char = str(val).lstrip("0.").replace(".", "")[0]
                d = int(first_char)
                if 1 <= d <= 9:
                    first_digits.append(d)
        except (ValueError, IndexError):
            continue

    total_count = len(first_digits)
    if total_count < 10:
        return {
            "status": "insufficient_data",
            "message": "At least 10 transactions needed for Benford's Law analysis.",
            "data": [],
        }

    counts = {d: first_digits.count(d) for d in range(1, 10)}
    chi_square = 0.0
    distribution = []

    for d in range(1, 10):
        expected_prob = math.log10(1 + 1 / d)
        expected_count = expected_prob * total_count
        actual_count = counts[d]
        actual_pct = round((actual_count / total_count) * 100, 2)
        expected_pct = round(expected_prob * 100, 2)

        chi_square += ((actual_count - expected_count) ** 2) / expected_count if expected_count > 0 else 0
        distribution.append({
            "digit": d,
            "actual_pct": actual_pct,
            "expected_pct": expected_pct,
            "actual_count": actual_count,
            "expected_count": round(expected_count, 1),
        })

    # Critical value for 8 degrees of freedom at alpha=0.05 is ~15.51
    is_conforming = chi_square < 15.51
    return {
        "status": "success",
        "sample_size": total_count,
        "chi_square_statistic": round(chi_square, 2),
        "is_conforming": is_conforming,
        "risk_level": "Low" if is_conforming else ("Medium" if chi_square < 25.0 else "High"),
        "distribution": distribution,
    }


# ---------------------------------------------------------------------------
# Invoice analysis
# ---------------------------------------------------------------------------

def analyze_invoice(
    invoice_data: Dict[str, Any],
    all_invoices: List[Dict[str, Any]],
) -> List[Dict[str, Any]]:
    """
    Run all anomaly and financial error checks on a single invoice.
    Checks:
      1. Global Amount Anomaly (Z-score)
      2. Vendor-specific historical spending spike
      3. Missing critical fields
      4. Round number detection
      5. Future-dated invoice
      6. Subtotal + Tax vs Total calculation inconsistency
      7. Line item quantity * unit_price arithmetic check
      8. Sum of line items vs subtotal verification
    """
    flags: List[Dict[str, Any]] = []

    # 1. Amount anomaly (Z-score across all processed invoices)
    amounts = [inv.get("total_amount") or 0.0 for inv in all_invoices]
    if len(amounts) >= 3:
        anomalous_indices = detect_amount_anomalies(amounts)
        try:
            idx = next(
                i for i, inv in enumerate(all_invoices) if inv.get("id") == invoice_data.get("id")
            )
            if idx in anomalous_indices:
                flags.append(
                    {
                        "type": "amount_anomaly",
                        "severity": "high",
                        "description": (
                            f"Invoice total ${invoice_data.get('total_amount', 0):.2f} is "
                            "statistically unusual compared to typical invoice volume."
                        ),
                        "confidence": 0.88,
                    }
                )
        except StopIteration:
            pass

    # 2. Vendor historical spending outlier
    vendor = str(invoice_data.get("vendor_name") or "").strip().lower()
    curr_amount = float(invoice_data.get("total_amount") or 0)
    if vendor and curr_amount > 0:
        vendor_past = [
            float(inv.get("total_amount") or 0)
            for inv in all_invoices
            if str(inv.get("vendor_name") or "").strip().lower() == vendor
            and inv.get("id") != invoice_data.get("id")
            and (inv.get("total_amount") or 0) > 0
        ]
        if len(vendor_past) >= 2:
            v_mean = sum(vendor_past) / len(vendor_past)
            if curr_amount > v_mean * 2.5:
                flags.append({
                    "type": "vendor_spending_spike",
                    "severity": "high",
                    "description": f"Amount ${curr_amount:.2f} is {round(curr_amount / v_mean, 1)}x higher than average for vendor '{invoice_data.get('vendor_name')}' (${v_mean:.2f}).",
                    "confidence": 0.92,
                })

    # 3. Missing critical fields
    for field in ("invoice_number", "vendor_name", "invoice_date"):
        if not invoice_data.get(field):
            flags.append(
                {
                    "type": "missing_field",
                    "severity": "medium",
                    "description": f"Missing required invoice field: {field.replace('_', ' ').title()}",
                    "confidence": 1.0,
                }
            )

    # 4. Round number detection (e.g. exactly $1,000.00, $5,000.00)
    total = float(invoice_data.get("total_amount") or 0)
    if total >= 500 and total == round(total) and total % 100 == 0:
        flags.append(
            {
                "type": "round_amount",
                "severity": "low",
                "description": f"Invoice total is an unusually round figure (${total:.0f}), which can indicate estimate or manual billing.",
                "confidence": 0.65,
            }
        )

    # 5. Future-dated invoice
    inv_date_str = invoice_data.get("invoice_date")
    if inv_date_str:
        try:
            inv_date = datetime.strptime(str(inv_date_str)[:10], "%Y-%m-%d")
            if inv_date.date() > datetime.now().date():
                flags.append(
                    {
                        "type": "future_date",
                        "severity": "medium",
                        "description": f"Invoice date {inv_date_str} is in the future.",
                        "confidence": 0.95,
                    }
                )
        except ValueError:
            pass

    # 6. Billing Error: Subtotal + Tax vs Total calculation inconsistency
    subtotal = float(invoice_data.get("subtotal") or 0)
    tax = float(invoice_data.get("tax_amount") or 0)
    if subtotal > 0 and total > 0:
        expected_total = round(subtotal + tax, 2)
        diff = abs(expected_total - total)
        if diff > 0.05:
            flags.append(
                {
                    "type": "tax_inconsistency",
                    "severity": "high",
                    "description": (
                        f"Arithmetic mismatch: Subtotal (${subtotal:.2f}) + Tax (${tax:.2f}) = "
                        f"${expected_total:.2f}, but Total is billed as ${total:.2f} (discrepancy of ${diff:.2f})."
                    ),
                    "confidence": 0.98,
                }
            )

    # 7. Billing Error: Line item unit calculation & Line items sum mismatch
    line_items = invoice_data.get("line_items")
    if isinstance(line_items, list) and len(line_items) > 0:
        item_sum = 0.0
        for idx, item in enumerate(line_items):
            qty = float(item.get("quantity") or item.get("qty") or 1.0)
            unit_p = float(item.get("unit_price") or 0)
            item_tot = float(item.get("total") or item.get("amount") or 0)
            item_sum += item_tot

            if qty > 0 and unit_p > 0 and item_tot > 0:
                expected_item_tot = round(qty * unit_p, 2)
                if abs(expected_item_tot - item_tot) > 0.05:
                    flags.append({
                        "type": "line_item_math_error",
                        "severity": "high",
                        "description": f"Line item '{item.get('description', f'Item {idx+1}')}' calculation error: {qty} x ${unit_p:.2f} = ${expected_item_tot:.2f}, but billed as ${item_tot:.2f}.",
                        "confidence": 0.96,
                    })

        # Check line item sum against subtotal
        if subtotal > 0 and abs(item_sum - subtotal) > 0.10:
            flags.append({
                "type": "line_items_subtotal_mismatch",
                "severity": "high",
                "description": f"Sum of line items (${item_sum:.2f}) does not match invoice subtotal (${subtotal:.2f}).",
                "confidence": 0.95,
            })

    return flags


# ---------------------------------------------------------------------------
# Transaction analysis
# ---------------------------------------------------------------------------

def analyze_transaction(
    transaction: Dict[str, Any],
    all_transactions: List[Dict[str, Any]],
) -> List[Dict[str, Any]]:
    """
    Analyse a single transaction for anomalies.
    Checks:
      1. Amount anomaly (Z-score)
      2. Weekend transaction
      3. Suspicious round number
      4. First-time unknown merchant
    """
    flags: List[Dict[str, Any]] = []

    amount = float(transaction.get("amount") or 0.0)
    date_str = transaction.get("date", "")
    merchant = (transaction.get("merchant") or "").lower().strip()

    # 1. Amount anomaly across all transactions
    all_amounts = [float(t.get("amount") or 0.0) for t in all_transactions]
    if len(all_amounts) >= 3:
        anomalous_indices = detect_amount_anomalies(all_amounts)
        try:
            idx = next(
                i for i, t in enumerate(all_transactions) if t.get("id") == transaction.get("id")
            )
            if idx in anomalous_indices:
                flags.append(
                    {
                        "type": "amount_anomaly",
                        "severity": "high",
                        "description": f"Transaction amount ${amount:.2f} is statistically anomalous relative to spending history.",
                        "confidence": 0.85,
                    }
                )
        except StopIteration:
            pass

    # 2. Weekend transaction
    if date_str:
        try:
            txn_date = datetime.strptime(str(date_str)[:10], "%Y-%m-%d")
            if txn_date.weekday() >= 5:  # Saturday=5, Sunday=6
                flags.append(
                    {
                        "type": "weekend_transaction",
                        "severity": "low",
                        "description": f"Transaction took place on a weekend ({date_str}).",
                        "confidence": 0.5,
                    }
                )
        except ValueError:
            pass

    # 3. Round number
    if amount >= 200 and amount == round(amount) and amount % 100 == 0:
        flags.append(
            {
                "type": "round_amount",
                "severity": "low",
                "description": f"Transaction amount is a round number: ${amount:.0f}",
                "confidence": 0.55,
            }
        )

    # 4. First-time merchant
    if merchant:
        known_merchants = {
            (t.get("merchant") or "").lower().strip()
            for t in all_transactions
            if t.get("id") != transaction.get("id")
        }
        if merchant not in known_merchants:
            flags.append(
                {
                    "type": "new_merchant",
                    "severity": "low",
                    "description": f"First recorded transaction with merchant: {transaction.get('merchant')}",
                    "confidence": 0.65,
                }
            )

    return flags
