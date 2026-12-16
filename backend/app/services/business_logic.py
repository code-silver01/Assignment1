import calendar
from datetime import date, datetime, timedelta, timezone
from decimal import Decimal, ROUND_HALF_UP
from typing import Dict
from zoneinfo import ZoneInfo, ZoneInfoNotFoundError

try:
    IST_TZ = ZoneInfo("Asia/Kolkata")
except ZoneInfoNotFoundError:
    IST_TZ = timezone(timedelta(hours=5, minutes=30))

TWO_PLACES = Decimal("0.01")

BILLING_CYCLE_MONTHS: Dict[str, int] = {
    "Monthly": 1,
    "Quarterly": 3,
    "Half-Yearly": 6,
    "Yearly": 12,
}

MONTHLY_DIVISORS: Dict[str, Decimal] = {
    "Monthly": Decimal("1"),
    "Quarterly": Decimal("3"),
    "Half-Yearly": Decimal("6"),
    "Yearly": Decimal("12"),
}

ANNUAL_MULTIPLIERS: Dict[str, Decimal] = {
    "Monthly": Decimal("12"),
    "Quarterly": Decimal("4"),
    "Half-Yearly": Decimal("2"),
    "Yearly": Decimal("1"),
}


def round_inr(value: Decimal) -> Decimal:
    """Round a Decimal monetary value to 2 decimal places using standard half-up rounding."""
    return value.quantize(TWO_PLACES, rounding=ROUND_HALF_UP)


def get_today_ist() -> date:
    """Return the current calendar date in Indian Standard Time (IST)."""
    return datetime.now(IST_TZ).date()


def is_within_next_30_days(target_date: date, reference_date: date | None = None) -> bool:
    """Return True if target_date falls between reference_date (inclusive) and +30 days (inclusive)."""
    today = reference_date or get_today_ist()
    return today <= target_date <= (today + timedelta(days=30))


def calculate_next_renewal_date(current_renewal_date: date, billing_cycle: str) -> date:
    """
    Calculate the next renewal date using calendar months rather than fixed days.
    Clamps to the last valid day of the target month if the day overflows (e.g., Jan 31 -> Feb 28/29).
    """
    months_to_add = BILLING_CYCLE_MONTHS.get(billing_cycle)
    if months_to_add is None:
        raise ValueError(f"Unsupported billing cycle: {billing_cycle}")

    total_months = (current_renewal_date.month - 1) + months_to_add
    target_year = current_renewal_date.year + (total_months // 12)
    target_month = (total_months % 12) + 1
    max_day = calendar.monthrange(target_year, target_month)[1]
    target_day = min(current_renewal_date.day, max_day)
    return date(target_year, target_month, target_day)


def calculate_monthly_equivalent(cost: Decimal, billing_cycle: str) -> Decimal:
    """Calculate monthly equivalent cost in INR for a given billing cycle."""
    divisor = MONTHLY_DIVISORS.get(billing_cycle)
    if divisor is None:
        raise ValueError(f"Unsupported billing cycle: {billing_cycle}")
    return round_inr(Decimal(cost) / divisor)


def calculate_annual_equivalent(cost: Decimal, billing_cycle: str) -> Decimal:
    """Calculate annual equivalent cost in INR for a given billing cycle."""
    multiplier = ANNUAL_MULTIPLIERS.get(billing_cycle)
    if multiplier is None:
        raise ValueError(f"Unsupported billing cycle: {billing_cycle}")
    return round_inr(Decimal(cost) * multiplier)


def calculate_license_metrics(
    cost: Decimal, billing_cycle: str, total_licenses: int, used_licenses: int
) -> Dict[str, Decimal | int | bool]:
    """Compute unused licenses, utilization %, underutilized flag (<50%), and monthly unused cost."""
    unused_licenses = max(0, total_licenses - used_licenses)
    utilization_pct = round_inr((Decimal(used_licenses) / Decimal(total_licenses)) * Decimal("100"))
    monthly_eq = calculate_monthly_equivalent(cost, billing_cycle)
    unused_ratio = Decimal(unused_licenses) / Decimal(total_licenses)
    estimated_monthly_unused_cost = round_inr(monthly_eq * unused_ratio)
    return {
        "unused_licenses": unused_licenses,
        "license_utilization_pct": utilization_pct,
        "is_underutilized": utilization_pct < Decimal("50.00"),
        "monthly_equivalent_cost": monthly_eq,
        "annual_equivalent_cost": calculate_annual_equivalent(cost, billing_cycle),
        "estimated_monthly_unused_cost": estimated_monthly_unused_cost,
    }
