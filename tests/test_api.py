from datetime import date, timedelta
from decimal import Decimal
import sys
from pathlib import Path

import pytest
from fastapi.testclient import TestClient
from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker
from sqlalchemy.pool import StaticPool

# Ensure backend package is importable
BACKEND_DIR = Path(__file__).resolve().parent.parent / "backend"
if str(BACKEND_DIR) not in sys.path:
    sys.path.insert(0, str(BACKEND_DIR))

from app.database import Base, get_db  # noqa: E402
from app.main import app  # noqa: E402
from app.services.business_logic import (  # noqa: E402
    calculate_annual_equivalent,
    calculate_license_metrics,
    calculate_monthly_equivalent,
    calculate_next_renewal_date,
    get_today_ist,
)

# Isolated in-memory relational SQLite engine for fast deterministic API tests
SQLALCHEMY_TEST_URL = "sqlite:///:memory:"
engine = create_engine(
    SQLALCHEMY_TEST_URL,
    connect_args={"check_same_thread": False},
    poolclass=StaticPool,
)
TestingSessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)


@pytest.fixture()
def client():
    Base.metadata.create_all(bind=engine)

    def override_get_db():
        db = TestingSessionLocal()
        try:
            yield db
        finally:
            db.close()

    app.dependency_overrides[get_db] = override_get_db
    with TestClient(app) as c:
        yield c
    app.dependency_overrides.clear()
    Base.metadata.drop_all(bind=engine)


# -------------------- Unit Tests: Business Logic --------------------
def test_calendar_renewal_dates():
    base = date(2027, 1, 15)
    assert calculate_next_renewal_date(base, "Monthly") == date(2027, 2, 15)
    assert calculate_next_renewal_date(base, "Quarterly") == date(2027, 4, 15)
    assert calculate_next_renewal_date(base, "Half-Yearly") == date(2027, 7, 15)
    assert calculate_next_renewal_date(base, "Yearly") == date(2028, 1, 15)
    # End-of-month clamping: Jan 31 + 1 month -> Feb 28 (non-leap year 2027)
    assert calculate_next_renewal_date(date(2027, 1, 31), "Monthly") == date(2027, 2, 28)


def test_expense_equivalents_inr():
    assert calculate_monthly_equivalent(Decimal("10000"), "Monthly") == Decimal("10000.00")
    assert calculate_annual_equivalent(Decimal("10000"), "Monthly") == Decimal("120000.00")

    assert calculate_monthly_equivalent(Decimal("24000"), "Yearly") == Decimal("2000.00")
    assert calculate_annual_equivalent(Decimal("24000"), "Yearly") == Decimal("24000.00")

    assert calculate_monthly_equivalent(Decimal("30000"), "Quarterly") == Decimal("10000.00")
    assert calculate_annual_equivalent(Decimal("30000"), "Quarterly") == Decimal("120000.00")

    assert calculate_monthly_equivalent(Decimal("60000"), "Half-Yearly") == Decimal("10000.00")
    assert calculate_annual_equivalent(Decimal("60000"), "Half-Yearly") == Decimal("120000.00")


def test_license_utilization_and_unused_cost():
    metrics = calculate_license_metrics(Decimal("10000"), "Monthly", total_licenses=20, used_licenses=12)
    assert metrics["unused_licenses"] == 8
    assert metrics["license_utilization_pct"] == Decimal("60.00")
    assert metrics["is_underutilized"] is False
    assert metrics["estimated_monthly_unused_cost"] == Decimal("4000.00")

    low_metrics = calculate_license_metrics(Decimal("10000"), "Monthly", total_licenses=20, used_licenses=8)
    assert low_metrics["license_utilization_pct"] == Decimal("40.00")
    assert low_metrics["is_underutilized"] is True


# -------------------- Integration Tests: Employees --------------------
def test_employee_crud_and_uniqueness(client):
    res = client.post(
        "/employees",
        json={
            "employee_id": "EMP-001",
            "employee_name": "Aarav Sharma",
            "email": "aarav@example.com",
            "department": "Engineering",
            "employment_status": "Active",
        },
    )
    assert res.status_code == 201
    emp = res.json()
    assert emp["employee_id"] == "EMP-001"

    # Duplicate employee_id
    dup_id = client.post(
        "/employees",
        json={
            "employee_id": "EMP-001",
            "employee_name": "Other",
            "email": "other@example.com",
            "department": "Product",
        },
    )
    assert dup_id.status_code == 409

    # Duplicate email
    dup_email = client.post(
        "/employees",
        json={
            "employee_id": "EMP-002",
            "employee_name": "Other",
            "email": "AARAV@example.com",
            "department": "Product",
        },
    )
    assert dup_email.status_code == 409

    # Filter by department
    filtered = client.get("/employees?department=Engineering").json()
    assert len(filtered) == 1


# -------------------- Integration Tests: IT Assets --------------------
def test_asset_lifecycle_and_assignment_rules(client):
    active_emp = client.post(
        "/employees",
        json={
            "employee_id": "EMP-101",
            "employee_name": "Priya Nair",
            "email": "priya@example.com",
            "department": "Product",
            "employment_status": "Active",
        },
    ).json()
    inactive_emp = client.post(
        "/employees",
        json={
            "employee_id": "EMP-102",
            "employee_name": "Kabir Mehta",
            "email": "kabir@example.com",
            "department": "Engineering",
            "employment_status": "Inactive",
        },
    ).json()

    today = get_today_ist()
    # Invalid warranty before purchase
    bad_asset = client.post(
        "/assets",
        json={
            "asset_code": "AST-BAD",
            "asset_name": "Bad Laptop",
            "asset_category": "Laptop",
            "brand": "Apple",
            "model": "M3",
            "serial_number": "SN-1",
            "purchase_date": str(today),
            "purchase_price": 100000,
            "warranty_expiry_date": str(today - timedelta(days=5)),
        },
    )
    assert bad_asset.status_code == 422

    # Valid asset creation (defaults to Available)
    asset = client.post(
        "/assets",
        json={
            "asset_code": "AST-001",
            "asset_name": "MacBook Pro 16",
            "asset_category": "Laptop",
            "brand": "Apple",
            "model": "MBP16",
            "serial_number": "SN-MBP-001",
            "purchase_date": str(today - timedelta(days=30)),
            "purchase_price": 200000,
            "warranty_expiry_date": str(today + timedelta(days=15)),
        },
    ).json()
    assert asset["asset_status"] == "Available"

    # Cannot assign to inactive employee
    res_inactive = client.post(
        f"/assets/{asset['id']}/assign", json={"employee_id": inactive_emp["id"]}
    )
    assert res_inactive.status_code == 400

    # Assign to active employee -> status becomes Assigned
    res_assign = client.post(
        f"/assets/{asset['id']}/assign", json={"employee_id": active_emp["id"]}
    )
    assert res_assign.status_code == 200
    assert res_assign.json()["asset_status"] == "Assigned"
    assert res_assign.json()["assigned_employee_id"] == active_emp["id"]

    # Cannot assign already assigned asset
    res_double = client.post(
        f"/assets/{asset['id']}/assign", json={"employee_id": active_emp["id"]}
    )
    assert res_double.status_code == 400

    # Unassign -> status becomes Available
    res_unassign = client.post(f"/assets/{asset['id']}/unassign")
    assert res_unassign.status_code == 200
    assert res_unassign.json()["asset_status"] == "Available"
    assert res_unassign.json()["assigned_employee_id"] is None

    # Mark Under Maintenance -> cannot assign
    client.patch(f"/assets/{asset['id']}", json={"asset_status": "Under Maintenance"})
    res_maint = client.post(
        f"/assets/{asset['id']}/assign", json={"employee_id": active_emp["id"]}
    )
    assert res_maint.status_code == 400


# -------------------- Integration Tests: Subscriptions & Dashboard --------------------
def test_subscriptions_and_dashboard_calculations(client):
    today = get_today_ist()

    # Active Monthly ₹10,000
    s1 = client.post(
        "/subscriptions",
        json={
            "subscription_name": "Google Workspace",
            "service_provider": "Google",
            "subscription_category": "Productivity Software",
            "subscription_cost": 10000,
            "billing_cycle": "Monthly",
            "subscription_start_date": "2026-01-15",
            "next_renewal_date": str(today + timedelta(days=10)),
            "total_licenses": 20,
            "used_licenses": 12,
            "subscription_status": "Active",
            "auto_renewal": True,
        },
    ).json()

    # Active Yearly ₹24,000
    client.post(
        "/subscriptions",
        json={
            "subscription_name": "GitHub",
            "service_provider": "GitHub",
            "subscription_category": "Developer Tools",
            "subscription_cost": 24000,
            "billing_cycle": "Yearly",
            "subscription_start_date": "2026-01-15",
            "next_renewal_date": str(today + timedelta(days=45)),
            "total_licenses": 10,
            "used_licenses": 4,
            "subscription_status": "Active",
            "auto_renewal": True,
        },
    )

    # Cancelled Monthly ₹50,000 (must be excluded from expenses)
    client.post(
        "/subscriptions",
        json={
            "subscription_name": "Legacy Tool",
            "service_provider": "Legacy",
            "subscription_category": "Other",
            "subscription_cost": 50000,
            "billing_cycle": "Monthly",
            "subscription_start_date": "2026-01-15",
            "next_renewal_date": str(today + timedelta(days=5)),
            "total_licenses": 10,
            "used_licenses": 0,
            "subscription_status": "Cancelled",
            "auto_renewal": False,
        },
    )

    summary = client.get("/dashboard/summary").json()
    assert summary["active_software_subscriptions"] == 2
    assert Decimal(summary["estimated_monthly_subscription_expenses"]) == Decimal("12000.00")
    assert Decimal(summary["estimated_annual_subscription_expenses"]) == Decimal("144000.00")
    assert summary["subscriptions_renewing_within_30_days"] == 1
    assert summary["total_unused_software_licenses"] == 14

    # Renew active subscription
    renewed = client.post(f"/subscriptions/{s1['id']}/renew").json()
    expected_next = calculate_next_renewal_date(today + timedelta(days=10), "Monthly")
    assert renewed["next_renewal_date"] == str(expected_next)
