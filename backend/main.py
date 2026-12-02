"""
FastAPI Main Application — Invoice AI Platform.
Provides API endpoints for invoice OCR extraction, anomaly detection,
transaction monitoring, financial analytics, and thesis evaluation benchmarks.
"""

import os
from contextlib import asynccontextmanager
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles

from core.config import settings
from core.database import create_all_tables, AsyncSessionLocal
from api.auth import router as auth_router
from api.invoices import router as invoices_router
from api.transactions import router as transactions_router
from api.analytics import router as analytics_router
from api.dev import router as dev_router, seed_demo_data
from api.evaluation import router as evaluation_router


@asynccontextmanager
async def lifespan(app: FastAPI):
    # Ensure tables exist
    await create_all_tables()
    # Ensure upload directory exists
    os.makedirs(settings.UPLOAD_DIR, exist_ok=True)
    # Seed demo data if database is fresh
    try:
        async with AsyncSessionLocal() as session:
            await seed_demo_data(session)
    except Exception as e:
        print(f"[Startup Warning] Could not auto-seed demo data: {e}")
    yield


app = FastAPI(
    title="Invoice AI Platform",
    description="An AI-Driven Invoice Processing and Financial Anomaly Detection Platform for SMEs",
    version="1.0.0",
    lifespan=lifespan,
)

# CORS configuration
app.add_middleware(
    CORSMiddleware,
    allow_origins=["https://invoice-automation-system-v2-lfpw.vercel.app"],
    allow_origin_regex="https://.*\\.vercel\\.app",
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Mount Uploads directory
os.makedirs(settings.UPLOAD_DIR, exist_ok=True)
app.mount("/uploads", StaticFiles(directory=settings.UPLOAD_DIR), name="uploads")

# Include API routers under /api and root prefixes for maximum client compatibility
for r in [auth_router, invoices_router, transactions_router, analytics_router, dev_router, evaluation_router]:
    app.include_router(r, prefix="/api")
    app.include_router(r)


@app.get("/")
async def root():
    return {
        "platform": "Invoice AI & Financial Error Detection System",
        "status": "operational",
        "documentation": "/docs",
        "version": "1.0.0",
        "features": [
            "OCR Invoice Field Extraction",
            "Automated Expense Categorization",
            "Duplicate Invoice Identification",
            "Statistical Transaction Anomaly Detection (Z-score & MAD)",
            "Billing Error & Calculation Discrepancy Detection",
            "Benford's Law Fraud Distribution Analysis",
            "Thesis Research Evaluation Suite (RO1, RO2, RO3)",
        ],
    }


if __name__ == "__main__":
    import uvicorn
    uvicorn.run("main:app", host="0.0.0.0", port=8000, reload=True)
