from typing import List, Optional

from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy import or_
from sqlalchemy.orm import Session, joinedload

from app.database import get_db
from app.models import Subscription, SubscriptionRenewalHistory
from app.schemas import (
    SubscriptionCreate,
    SubscriptionDetailOut,
    SubscriptionOut,
    SubscriptionRenewalHistoryOut,
    SubscriptionUpdate,
)
from app.services.business_logic import (
    calculate_license_metrics,
    calculate_next_renewal_date,
    get_today_ist,
    is_within_next_30_days,
)

router = APIRouter(prefix="/subscriptions", tags=["Software Subscriptions"])


def serialize_subscription(sub: Subscription) -> SubscriptionOut:
    metrics = calculate_license_metrics(
        cost=sub.subscription_cost,
        billing_cycle=sub.billing_cycle,
        total_licenses=sub.total_licenses,
        used_licenses=sub.used_licenses,
    )
    today_ist = get_today_ist()
    renewing_soon = sub.subscription_status == "Active" and is_within_next_30_days(
        sub.next_renewal_date, today_ist
    )
    return SubscriptionOut(
        id=sub.id,
        subscription_name=sub.subscription_name,
        service_provider=sub.service_provider,
        subscription_category=sub.subscription_category,
        subscription_cost=sub.subscription_cost,
        billing_cycle=sub.billing_cycle,
        subscription_start_date=sub.subscription_start_date,
        next_renewal_date=sub.next_renewal_date,
        total_licenses=sub.total_licenses,
        used_licenses=sub.used_licenses,
        unused_licenses=metrics["unused_licenses"],
        license_utilization_pct=metrics["license_utilization_pct"],
        is_underutilized=metrics["is_underutilized"],
        monthly_equivalent_cost=metrics["monthly_equivalent_cost"],
        annual_equivalent_cost=metrics["annual_equivalent_cost"],
        estimated_monthly_unused_cost=metrics["estimated_monthly_unused_cost"],
        subscription_status=sub.subscription_status,
        auto_renewal=sub.auto_renewal,
        notes=sub.notes,
        renewing_soon=renewing_soon,
        created_at=sub.created_at,
        updated_at=sub.updated_at,
    )


@router.post("", response_model=SubscriptionOut, status_code=status.HTTP_201_CREATED)
def create_subscription(payload: SubscriptionCreate, db: Session = Depends(get_db)):
    sub = Subscription(
        subscription_name=payload.subscription_name.strip(),
        service_provider=payload.service_provider.strip(),
        subscription_category=payload.subscription_category,
        subscription_cost=payload.subscription_cost,
        billing_cycle=payload.billing_cycle,
        subscription_start_date=payload.subscription_start_date,
        next_renewal_date=payload.next_renewal_date,
        total_licenses=payload.total_licenses,
        used_licenses=payload.used_licenses,
        subscription_status=payload.subscription_status,
        auto_renewal=payload.auto_renewal,
        notes=payload.notes.strip() if payload.notes else None,
    )
    db.add(sub)
    db.commit()
    db.refresh(sub)
    return serialize_subscription(sub)


@router.get("", response_model=List[SubscriptionOut])
def list_subscriptions(
    category: Optional[str] = Query(None, description="Filter by subscription category"),
    subscription_status: Optional[str] = Query(
        None, alias="status", description="Filter by status (Active, Expired, Cancelled)"
    ),
    billing_cycle: Optional[str] = Query(None, description="Filter by billing cycle"),
    search: Optional[str] = Query(
        None, description="Search by subscription name or service provider"
    ),
    db: Session = Depends(get_db),
):
    query = db.query(Subscription)

    if category:
        query = query.filter(Subscription.subscription_category == category)
    if subscription_status:
        query = query.filter(Subscription.subscription_status == subscription_status)
    if billing_cycle:
        query = query.filter(Subscription.billing_cycle == billing_cycle)
    if search:
        term = f"%{search.strip()}%"
        query = query.filter(
            or_(
                Subscription.subscription_name.ilike(term),
                Subscription.service_provider.ilike(term),
            )
        )

    subs = query.order_by(Subscription.next_renewal_date.asc(), Subscription.id.desc()).all()
    return [serialize_subscription(s) for s in subs]


@router.get("/{sub_pk}", response_model=SubscriptionDetailOut)
def get_subscription(sub_pk: int, db: Session = Depends(get_db)):
    sub = (
        db.query(Subscription)
        .options(joinedload(Subscription.renewal_history))
        .filter(Subscription.id == sub_pk)
        .first()
    )
    if not sub:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Subscription with id {sub_pk} not found.",
        )

    base = serialize_subscription(sub)
    history = [
        SubscriptionRenewalHistoryOut.model_validate(h)
        for h in sorted(sub.renewal_history, key=lambda x: x.renewed_at, reverse=True)
    ]
    return SubscriptionDetailOut(**base.model_dump(), renewal_history=history)


@router.patch("/{sub_pk}", response_model=SubscriptionOut)
def update_subscription(sub_pk: int, payload: SubscriptionUpdate, db: Session = Depends(get_db)):
    sub = db.query(Subscription).filter(Subscription.id == sub_pk).first()
    if not sub:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Subscription with id {sub_pk} not found.",
        )

    new_total = payload.total_licenses if payload.total_licenses is not None else sub.total_licenses
    new_used = payload.used_licenses if payload.used_licenses is not None else sub.used_licenses
    if new_used > new_total:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Used licenses cannot exceed purchased licenses.",
        )

    new_start = (
        payload.subscription_start_date
        if payload.subscription_start_date is not None
        else sub.subscription_start_date
    )
    new_renewal = (
        payload.next_renewal_date if payload.next_renewal_date is not None else sub.next_renewal_date
    )
    if new_renewal < new_start:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Next renewal date cannot be earlier than the subscription start date.",
        )

    if payload.subscription_name is not None:
        sub.subscription_name = payload.subscription_name.strip()
    if payload.service_provider is not None:
        sub.service_provider = payload.service_provider.strip()
    if payload.subscription_category is not None:
        sub.subscription_category = payload.subscription_category
    if payload.subscription_cost is not None:
        sub.subscription_cost = payload.subscription_cost
    if payload.billing_cycle is not None:
        sub.billing_cycle = payload.billing_cycle
    if payload.subscription_start_date is not None:
        sub.subscription_start_date = payload.subscription_start_date
    if payload.next_renewal_date is not None:
        sub.next_renewal_date = payload.next_renewal_date
    if payload.total_licenses is not None:
        sub.total_licenses = payload.total_licenses
    if payload.used_licenses is not None:
        sub.used_licenses = payload.used_licenses
    if payload.subscription_status is not None:
        sub.subscription_status = payload.subscription_status
    if payload.auto_renewal is not None:
        sub.auto_renewal = payload.auto_renewal
    if payload.notes is not None:
        sub.notes = payload.notes.strip() if payload.notes else None

    db.commit()
    db.refresh(sub)
    return serialize_subscription(sub)


@router.post("/{sub_pk}/renew", response_model=SubscriptionOut)
def renew_subscription(sub_pk: int, db: Session = Depends(get_db)):
    sub = db.query(Subscription).filter(Subscription.id == sub_pk).first()
    if not sub:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Subscription with id {sub_pk} not found.",
        )

    if sub.subscription_status != "Active":
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Only active subscriptions can be renewed.",
        )

    previous_date = sub.next_renewal_date
    new_date = calculate_next_renewal_date(previous_date, sub.billing_cycle)
    sub.next_renewal_date = new_date

    db.add(
        SubscriptionRenewalHistory(
            subscription_id=sub.id,
            previous_renewal_date=previous_date,
            new_renewal_date=new_date,
            renewed_cost=sub.subscription_cost,
        )
    )
    db.commit()
    db.refresh(sub)
    return serialize_subscription(sub)
