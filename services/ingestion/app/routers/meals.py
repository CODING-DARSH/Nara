import uuid
from datetime import datetime, timezone
from typing import Optional

import httpx
from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy import select, func
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.config import get_settings
from app.core.database import get_db
from app.core.kafka import emit
from app.core.security import decode_access_token
from app.models.food_event import FoodEvent
from app.schemas.ingestion import (
    TextLogRequest,
    BarcodeScanRequest,
    FoodEventResponse,
    EventStatusResponse,
    FoodEventListResponse,
    MealContext,
)
from fastapi.security import HTTPAuthorizationCredentials, HTTPBearer
from typing import Annotated

settings = get_settings()
router = APIRouter(prefix="/v1/meals", tags=["meals"])
bearer_scheme = HTTPBearer()


async def get_current_user_id(
    credentials: Annotated[HTTPAuthorizationCredentials, Depends(bearer_scheme)],
) -> uuid.UUID:
    token = credentials.credentials
    payload = decode_access_token(token)
    if not payload:
        raise HTTPException(status_code=401, detail="Invalid or expired token")
    return uuid.UUID(payload["sub"])


CurrentUserId = Annotated[uuid.UUID, Depends(get_current_user_id)]


# ── TEXT LOG ──────────────────────────────────────────────────

@router.post("/log", response_model=FoodEventResponse, status_code=status.HTTP_202_ACCEPTED)
async def log_meal_text(
    body: TextLogRequest,
    current_user_id: CurrentUserId,
    db: AsyncSession = Depends(get_db),
):
    """
    Log a meal by text description.
    Returns 202 immediately. Enrichment (NER + nutrition lookup) happens async.
    """
    occurred_at = body.occurred_at or datetime.now(timezone.utc)

    event = FoodEvent(
        user_id=current_user_id,
        event_type="manual_log",
        occurred_at=occurred_at,
        raw_input={
            "description": body.description,
            "input_type": "text",
        },
        meal_context=body.context.model_dump(),
        enrichment_status="pending",
    )
    db.add(event)
    await db.commit()
    await db.refresh(event)

    # Emit to Redis Streams for async enrichment; fall back to direct HTTP enrichment if Redis fails
    enriched_via_stream = False
    try:
        await emit(
            topic="food.events.raw",
            payload={
                "event_id": str(event.id),
                "user_id": str(current_user_id),
                "event_type": "manual_log",
                "description": body.description,
            },
            key=str(current_user_id),  # partition by user_id
        )
        enriched_via_stream = True
    except Exception:
        pass

    if not enriched_via_stream:
        try:
            async with httpx.AsyncClient(timeout=5.0) as client:
                await client.post(f"{settings.ml_inference_url}/v1/enrich/{event.id}")
        except Exception:
            pass

    return FoodEventResponse(
        event_id=event.id,
        status="pending",
        message="Meal logged. Analysing nutritional content...",
        occurred_at=occurred_at,
    )


# ── BARCODE SCAN ──────────────────────────────────────────────

@router.post("/barcode", response_model=FoodEventResponse, status_code=status.HTTP_202_ACCEPTED)
async def log_meal_barcode(
    body: BarcodeScanRequest,
    current_user_id: CurrentUserId,
    db: AsyncSession = Depends(get_db),
):
    """
    Log a packaged food item by barcode.
    Looks up OpenFoodFacts / USDA database for exact nutrition.
    """
    occurred_at = body.occurred_at or datetime.now(timezone.utc)

    event = FoodEvent(
        user_id=current_user_id,
        event_type="barcode_scan",
        occurred_at=occurred_at,
        raw_input={
            "barcode": body.barcode,
            "input_type": "barcode",
        },
        meal_context=body.context.model_dump(),
        enrichment_status="pending",
    )
    db.add(event)
    await db.commit()
    await db.refresh(event)

    try:
        await emit(
            topic="food.events.raw",
            payload={
                "event_id": str(event.id),
                "user_id": str(current_user_id),
                "event_type": "barcode_scan",
                "barcode": body.barcode,
            },
            key=str(current_user_id),
        )
    except Exception:
        pass

    return FoodEventResponse(
        event_id=event.id,
        status="pending",
        message="Barcode received. Looking up nutritional information...",
        occurred_at=occurred_at,
    )


# ── EVENT STATUS ──────────────────────────────────────────────

@router.get("/{event_id}/status", response_model=EventStatusResponse)
async def get_event_status(
    event_id: uuid.UUID,
    current_user_id: CurrentUserId,
    db: AsyncSession = Depends(get_db),
):
    """Poll enrichment status of a food event."""
    result = await db.execute(
        select(FoodEvent).where(
            FoodEvent.id == event_id,
            FoodEvent.user_id == current_user_id,
        )
    )
    event = result.scalar_one_or_none()
    if not event:
        raise HTTPException(status_code=404, detail="Event not found")

    messages = {
        "pending": "In queue for analysis...",
        "processing": "Analysing nutritional content...",
        "done": "Analysis complete.",
        "failed": "Analysis failed. Please try logging again.",
    }

    return EventStatusResponse(
        event_id=event.id,
        enrichment_status=event.enrichment_status,
        enriched_at=event.enriched_at,
        message=messages.get(event.enrichment_status, "Unknown status"),
    )


# ── MEAL HISTORY ──────────────────────────────────────────────

@router.get("/history", response_model=FoodEventListResponse)
async def get_meal_history(
    current_user_id: CurrentUserId,
    page: int = 1,
    page_size: int = 20,
    db: AsyncSession = Depends(get_db),
):
    """Get paginated meal history for the current user."""
    if page_size > 100:
        page_size = 100

    offset = (page - 1) * page_size

    # Total count
    count_result = await db.execute(
        select(func.count(FoodEvent.id)).where(FoodEvent.user_id == current_user_id)
    )
    total = count_result.scalar()

    # Fetch page
    result = await db.execute(
        select(FoodEvent)
        .where(FoodEvent.user_id == current_user_id)
        .order_by(FoodEvent.occurred_at.desc())
        .offset(offset)
        .limit(page_size)
    )
    events = result.scalars().all()

    return FoodEventListResponse(
        events=[
            {
                "event_id": str(e.id),
                "event_type": e.event_type,
                "occurred_at": e.occurred_at.isoformat(),
                "enrichment_status": e.enrichment_status,
                "meal_context": e.meal_context,
                "description": e.raw_input.get("description", ""),
            }
            for e in events
        ],
        total=total,
        page=page,
        page_size=page_size,
    )

