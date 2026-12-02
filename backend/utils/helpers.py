"""Utility helpers shared across the application."""

import re
import uuid
from datetime import datetime
from typing import Any, Optional


def generate_id() -> str:
    """Generate a new UUID4 string."""
    return str(uuid.uuid4())


def now_iso() -> str:
    """Return the current UTC datetime as an ISO 8601 string."""
    return datetime.utcnow().isoformat() + "Z"


def safe_float(value: Any, default: float = 0.0) -> float:
    """Convert *value* to float, returning *default* on failure."""
    try:
        return float(value)
    except (TypeError, ValueError):
        return default


def sanitize_filename(name: str) -> str:
    """Remove unsafe characters from a filename."""
    name = re.sub(r"[^\w\s\-.]", "_", name)
    return name.strip()


def truncate(text: str, max_len: int = 255) -> str:
    """Truncate *text* to *max_len* characters."""
    if not text:
        return text
    return text[:max_len]


def build_pagination_meta(total: int, skip: int, limit: int) -> dict:
    """Return a pagination metadata dict."""
    return {
        "total": total,
        "skip": skip,
        "limit": limit,
        "has_next": skip + limit < total,
        "has_prev": skip > 0,
    }
