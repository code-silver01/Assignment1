from datetime import date, datetime
from decimal import Decimal
from typing import List, Literal, Optional

from pydantic import BaseModel, ConfigDict, EmailStr, Field, model_validator

EmploymentStatus = Literal["Active", "Inactive"]

AssetCategory = Literal[
    "Laptop",
    "Desktop",
    "Mobile Phone",
    "Monitor",
    "Networking Equipment",
    "Accessories",
    "Other",
]

AssetStatus = Literal["Available", "Assigned", "Under Maintenance", "Retired"]

SubscriptionCategory = Literal[
    "Productivity Software",
    "Cloud Infrastructure",
    "Artificial Intelligence",
    "Developer Tools",
    "Security",
    "Domain and Hosting",
    "Communication",
    "Other",
]

BillingCycle = Literal["Monthly", "Quarterly", "Half-Yearly", "Yearly"]
SubscriptionStatus = Literal["Active", "Expired", "Cancelled"]


# ---------------- Employee Schemas ----------------
class EmployeeCreate(BaseModel):
    employee_id: str = Field(..., min_length=1, max_length=50)
    employee_name: str = Field(..., min_length=1, max_length=150)
    email: EmailStr
    department: str = Field(..., min_length=1, max_length=100)
    employment_status: EmploymentStatus = "Active"


class EmployeeUpdate(BaseModel):
    employee_id: Optional[str] = Field(None, min_length=1, max_length=50)
    employee_name: Optional[str] = Field(None, min_length=1, max_length=150)
    email: Optional[EmailStr] = None
    department: Optional[str] = Field(None, min_length=1, max_length=100)
    employment_status: Optional[EmploymentStatus] = None


class EmployeeSummary(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    employee_id: str
    employee_name: str
    email: str
    department: str
    employment_status: str


class EmployeeOut(EmployeeSummary):
    created_at: datetime
    updated_at: datetime
    assigned_assets_count: int = 0


# ---------------- Asset Schemas ----------------
class AssetCreate(BaseModel):
    asset_code: str = Field(..., min_length=1, max_length=50)
    asset_name: str = Field(..., min_length=1, max_length=150)
    asset_category: AssetCategory
    brand: str = Field(..., min_length=1, max_length=100)
    model: str = Field(..., min_length=1, max_length=100)
    serial_number: str = Field(..., min_length=1, max_length=120)
    purchase_date: date
    purchase_price: Decimal = Field(..., gt=0)
    warranty_expiry_date: date
    notes: Optional[str] = None

    @model_validator(mode="after")
    def validate_dates(self) -> "AssetCreate":
        if self.warranty_expiry_date < self.purchase_date:
            raise ValueError("Warranty expiry date cannot be earlier than the purchase date.")
        return self


class AssetUpdate(BaseModel):
    asset_code: Optional[str] = Field(None, min_length=1, max_length=50)
    asset_name: Optional[str] = Field(None, min_length=1, max_length=150)
    asset_category: Optional[AssetCategory] = None
    brand: Optional[str] = Field(None, min_length=1, max_length=100)
    model: Optional[str] = Field(None, min_length=1, max_length=100)
    serial_number: Optional[str] = Field(None, min_length=1, max_length=120)
    purchase_date: Optional[date] = None
    purchase_price: Optional[Decimal] = Field(None, gt=0)
    warranty_expiry_date: Optional[date] = None
    asset_status: Optional[AssetStatus] = None
    notes: Optional[str] = None


class AssetAssignRequest(BaseModel):
    employee_id: int = Field(..., gt=0, description="Primary key ID of the active employee")
    notes: Optional[str] = None


class AssetUnassignRequest(BaseModel):
    notes: Optional[str] = None


class AssetHistoryOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    asset_id: int
    employee_id: Optional[int] = None
    employee_name: Optional[str] = None
    action: str
    action_date: datetime
    notes: Optional[str] = None


class AssetOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    asset_code: str
    asset_name: str
    asset_category: str
    brand: str
    model: str
    serial_number: str
    purchase_date: date
    purchase_price: Decimal
    warranty_expiry_date: date
    asset_status: str
    assigned_employee_id: Optional[int] = None
    assigned_employee: Optional[EmployeeSummary] = None
    notes: Optional[str] = None
    warranty_expiring_soon: bool = False
    created_at: datetime
    updated_at: datetime


class AssetDetailOut(AssetOut):
    assignment_history: List[AssetHistoryOut] = []


# ---------------- Subscription Schemas ----------------
class SubscriptionCreate(BaseModel):
    subscription_name: str = Field(..., min_length=1, max_length=150)
    service_provider: str = Field(..., min_length=1, max_length=150)
    subscription_category: SubscriptionCategory
    subscription_cost: Decimal = Field(..., gt=0)
    billing_cycle: BillingCycle
    subscription_start_date: date
    next_renewal_date: date
    total_licenses: int = Field(..., gt=0)
    used_licenses: int = Field(0, ge=0)
    subscription_status: SubscriptionStatus = "Active"
    auto_renewal: bool = True
    notes: Optional[str] = None

    @model_validator(mode="after")
    def validate_constraints(self) -> "SubscriptionCreate":
        if self.used_licenses > self.total_licenses:
            raise ValueError("Used licenses cannot exceed purchased licenses.")
        if self.next_renewal_date < self.subscription_start_date:
            raise ValueError("Next renewal date cannot be earlier than the subscription start date.")
        return self


class SubscriptionUpdate(BaseModel):
    subscription_name: Optional[str] = Field(None, min_length=1, max_length=150)
    service_provider: Optional[str] = Field(None, min_length=1, max_length=150)
    subscription_category: Optional[SubscriptionCategory] = None
    subscription_cost: Optional[Decimal] = Field(None, gt=0)
    billing_cycle: Optional[BillingCycle] = None
    subscription_start_date: Optional[date] = None
    next_renewal_date: Optional[date] = None
    total_licenses: Optional[int] = Field(None, gt=0)
    used_licenses: Optional[int] = Field(None, ge=0)
    subscription_status: Optional[SubscriptionStatus] = None
    auto_renewal: Optional[bool] = None
    notes: Optional[str] = None


class SubscriptionRenewalHistoryOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    subscription_id: int
    previous_renewal_date: date
    new_renewal_date: date
    renewed_cost: Decimal
    renewed_at: datetime


class SubscriptionOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    subscription_name: str
    service_provider: str
    subscription_category: str
    subscription_cost: Decimal
    billing_cycle: str
    subscription_start_date: date
    next_renewal_date: date
    total_licenses: int
    used_licenses: int
    unused_licenses: int
    license_utilization_pct: Decimal
    is_underutilized: bool
    monthly_equivalent_cost: Decimal
    annual_equivalent_cost: Decimal
    estimated_monthly_unused_cost: Decimal
    subscription_status: str
    auto_renewal: bool
    notes: Optional[str] = None
    renewing_soon: bool = False
    created_at: datetime
    updated_at: datetime


class SubscriptionDetailOut(SubscriptionOut):
    renewal_history: List[SubscriptionRenewalHistoryOut] = []


# ---------------- Dashboard Schemas ----------------
class DashboardSummaryOut(BaseModel):
    total_it_assets: int
    assigned_assets: int
    available_assets: int
    assets_under_maintenance: int
    retired_assets: int
    total_it_asset_purchase_value: Decimal
    active_software_subscriptions: int
    estimated_monthly_subscription_expenses: Decimal
    estimated_annual_subscription_expenses: Decimal
    subscriptions_renewing_within_30_days: int
    assets_warranty_expiring_within_30_days: int
    total_unused_software_licenses: int
    estimated_monthly_unused_license_cost: Decimal
    reference_date_ist: date


class BreakdownItem(BaseModel):
    label: str
    count: int
    value: Decimal


class UtilizationItem(BaseModel):
    id: int
    subscription_name: str
    service_provider: str
    total_licenses: int
    used_licenses: int
    unused_licenses: int
    utilization_pct: Decimal
    is_underutilized: bool
    estimated_monthly_unused_cost: Decimal


class DashboardExpensesOut(BaseModel):
    expenses_by_category: List[BreakdownItem]
    expenses_by_provider: List[BreakdownItem]
    assets_by_category: List[BreakdownItem]
    assets_by_status: List[BreakdownItem]
    license_utilization: List[UtilizationItem]


class DashboardUpcomingOut(BaseModel):
    reference_date_ist: date
    upcoming_renewals: List[SubscriptionOut]
    expiring_warranties: List[AssetOut]
