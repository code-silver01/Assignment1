from collections import defaultdict
from decimal import Decimal
from typing import Dict

from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session, joinedload

from app.database import get_db
from app.models import Asset, Subscription
from app.routers.assets import serialize_asset
from app.routers.subscriptions import serialize_subscription
from app.schemas import (
    BreakdownItem,
    DashboardExpensesOut,
    DashboardSummaryOut,
    DashboardUpcomingOut,
    UtilizationItem,
)
from app.services.business_logic import (
    calculate_license_metrics,
    get_today_ist,
    is_within_next_30_days,
    round_inr,
)

router = APIRouter(prefix="/dashboard", tags=["Dashboard"])


@router.get("/summary", response_model=DashboardSummaryOut)
def get_dashboard_summary(db: Session = Depends(get_db)):
    today_ist = get_today_ist()
    assets = db.query(Asset).all()
    subscriptions = db.query(Subscription).all()

    total_assets = len(assets)
    assigned_assets = sum(1 for a in assets if a.asset_status == "Assigned")
    available_assets = sum(1 for a in assets if a.asset_status == "Available")
    maintenance_assets = sum(1 for a in assets if a.asset_status == "Under Maintenance")
    retired_assets = sum(1 for a in assets if a.asset_status == "Retired")
    total_asset_value = round_inr(
        sum((Decimal(a.purchase_price) for a in assets), Decimal("0.00"))
    )
    warranties_expiring_soon = sum(
        1
        for a in assets
        if a.asset_status != "Retired"
        and is_within_next_30_days(a.warranty_expiry_date, today_ist)
    )

    active_subs = [s for s in subscriptions if s.subscription_status == "Active"]
    monthly_expenses = Decimal("0.00")
    annual_expenses = Decimal("0.00")
    total_unused_licenses = 0
    monthly_unused_cost = Decimal("0.00")
    renewing_soon_count = 0

    for sub in active_subs:
        metrics = calculate_license_metrics(
            cost=sub.subscription_cost,
            billing_cycle=sub.billing_cycle,
            total_licenses=sub.total_licenses,
            used_licenses=sub.used_licenses,
        )
        monthly_expenses += Decimal(metrics["monthly_equivalent_cost"])
        annual_expenses += Decimal(metrics["annual_equivalent_cost"])
        total_unused_licenses += int(metrics["unused_licenses"])
        monthly_unused_cost += Decimal(metrics["estimated_monthly_unused_cost"])
        if is_within_next_30_days(sub.next_renewal_date, today_ist):
            renewing_soon_count += 1

    return DashboardSummaryOut(
        total_it_assets=total_assets,
        assigned_assets=assigned_assets,
        available_assets=available_assets,
        assets_under_maintenance=maintenance_assets,
        retired_assets=retired_assets,
        total_it_asset_purchase_value=total_asset_value,
        active_software_subscriptions=len(active_subs),
        estimated_monthly_subscription_expenses=round_inr(monthly_expenses),
        estimated_annual_subscription_expenses=round_inr(annual_expenses),
        subscriptions_renewing_within_30_days=renewing_soon_count,
        assets_warranty_expiring_within_30_days=warranties_expiring_soon,
        total_unused_software_licenses=total_unused_licenses,
        estimated_monthly_unused_license_cost=round_inr(monthly_unused_cost),
        reference_date_ist=today_ist,
    )


@router.get("/expenses", response_model=DashboardExpensesOut)
def get_dashboard_expenses(db: Session = Depends(get_db)):
    assets = db.query(Asset).all()
    active_subs = (
        db.query(Subscription)
        .filter(Subscription.subscription_status == "Active")
        .order_by(Subscription.subscription_name.asc())
        .all()
    )

    cat_totals: Dict[str, Decimal] = defaultdict(lambda: Decimal("0.00"))
    cat_counts: Dict[str, int] = defaultdict(int)
    provider_totals: Dict[str, Decimal] = defaultdict(lambda: Decimal("0.00"))
    provider_counts: Dict[str, int] = defaultdict(int)
    utilization_items = []

    for sub in active_subs:
        metrics = calculate_license_metrics(
            cost=sub.subscription_cost,
            billing_cycle=sub.billing_cycle,
            total_licenses=sub.total_licenses,
            used_licenses=sub.used_licenses,
        )
        monthly_eq = Decimal(metrics["monthly_equivalent_cost"])
        cat_totals[sub.subscription_category] += monthly_eq
        cat_counts[sub.subscription_category] += 1
        provider_totals[sub.service_provider] += monthly_eq
        provider_counts[sub.service_provider] += 1

        utilization_items.append(
            UtilizationItem(
                id=sub.id,
                subscription_name=sub.subscription_name,
                service_provider=sub.service_provider,
                total_licenses=sub.total_licenses,
                used_licenses=sub.used_licenses,
                unused_licenses=int(metrics["unused_licenses"]),
                utilization_pct=Decimal(metrics["license_utilization_pct"]),
                is_underutilized=bool(metrics["is_underutilized"]),
                estimated_monthly_unused_cost=Decimal(metrics["estimated_monthly_unused_cost"]),
            )
        )

    asset_cat_counts: Dict[str, int] = defaultdict(int)
    asset_cat_values: Dict[str, Decimal] = defaultdict(lambda: Decimal("0.00"))
    asset_status_counts: Dict[str, int] = defaultdict(int)
    asset_status_values: Dict[str, Decimal] = defaultdict(lambda: Decimal("0.00"))

    for asset in assets:
        asset_cat_counts[asset.asset_category] += 1
        asset_cat_values[asset.asset_category] += Decimal(asset.purchase_price)
        asset_status_counts[asset.asset_status] += 1
        asset_status_values[asset.asset_status] += Decimal(asset.purchase_price)

    expenses_by_category = [
        BreakdownItem(label=k, count=cat_counts[k], value=round_inr(v))
        for k, v in sorted(cat_totals.items(), key=lambda x: x[1], reverse=True)
    ]
    expenses_by_provider = [
        BreakdownItem(label=k, count=provider_counts[k], value=round_inr(v))
        for k, v in sorted(provider_totals.items(), key=lambda x: x[1], reverse=True)
    ]
    assets_by_category = [
        BreakdownItem(label=k, count=v, value=round_inr(asset_cat_values[k]))
        for k, v in sorted(asset_cat_counts.items(), key=lambda x: x[1], reverse=True)
    ]
    assets_by_status = [
        BreakdownItem(label=k, count=v, value=round_inr(asset_status_values[k]))
        for k, v in sorted(asset_status_counts.items(), key=lambda x: x[1], reverse=True)
    ]

    return DashboardExpensesOut(
        expenses_by_category=expenses_by_category,
        expenses_by_provider=expenses_by_provider,
        assets_by_category=assets_by_category,
        assets_by_status=assets_by_status,
        license_utilization=utilization_items,
    )


@router.get("/upcoming-renewals", response_model=DashboardUpcomingOut)
def get_upcoming_renewals(db: Session = Depends(get_db)):
    today_ist = get_today_ist()

    active_subs = (
        db.query(Subscription)
        .filter(Subscription.subscription_status == "Active")
        .order_by(Subscription.next_renewal_date.asc())
        .all()
    )
    upcoming_renewals = [
        serialize_subscription(s)
        for s in active_subs
        if is_within_next_30_days(s.next_renewal_date, today_ist)
    ]

    assets = (
        db.query(Asset)
        .options(joinedload(Asset.assigned_employee))
        .filter(Asset.asset_status != "Retired")
        .order_by(Asset.warranty_expiry_date.asc())
        .all()
    )
    expiring_warranties = [
        serialize_asset(a)
        for a in assets
        if is_within_next_30_days(a.warranty_expiry_date, today_ist)
    ]

    return DashboardUpcomingOut(
        reference_date_ist=today_ist,
        upcoming_renewals=upcoming_renewals,
        expiring_warranties=expiring_warranties,
    )
