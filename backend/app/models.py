from datetime import date, datetime
from decimal import Decimal
from typing import List, Optional

from sqlalchemy import (
    Boolean,
    CheckConstraint,
    Date,
    DateTime,
    ForeignKey,
    Integer,
    Numeric,
    String,
    Text,
    func,
)
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.database import Base


class Employee(Base):
    __tablename__ = "employees"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, index=True)
    employee_id: Mapped[str] = mapped_column(String(50), unique=True, nullable=False)
    employee_name: Mapped[str] = mapped_column(String(150), nullable=False)
    email: Mapped[str] = mapped_column(String(255), unique=True, nullable=False)
    department: Mapped[str] = mapped_column(String(100), nullable=False, index=True)
    employment_status: Mapped[str] = mapped_column(
        String(20), nullable=False, default="Active", index=True
    )
    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), server_default=func.now(), nullable=False
    )
    updated_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), server_default=func.now(), onupdate=func.now(), nullable=False
    )

    assigned_assets: Mapped[List["Asset"]] = relationship(
        "Asset", back_populates="assigned_employee"
    )

    __table_args__ = (
        CheckConstraint("employment_status IN ('Active', 'Inactive')", name="chk_emp_status"),
    )


class Asset(Base):
    __tablename__ = "assets"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, index=True)
    asset_code: Mapped[str] = mapped_column(String(50), unique=True, nullable=False)
    asset_name: Mapped[str] = mapped_column(String(150), nullable=False)
    asset_category: Mapped[str] = mapped_column(String(50), nullable=False, index=True)
    brand: Mapped[str] = mapped_column(String(100), nullable=False)
    model: Mapped[str] = mapped_column(String(100), nullable=False)
    serial_number: Mapped[str] = mapped_column(String(120), nullable=False, index=True)
    purchase_date: Mapped[date] = mapped_column(Date, nullable=False)
    purchase_price: Mapped[Decimal] = mapped_column(Numeric(12, 2), nullable=False)
    warranty_expiry_date: Mapped[date] = mapped_column(Date, nullable=False, index=True)
    asset_status: Mapped[str] = mapped_column(
        String(30), nullable=False, default="Available", index=True
    )
    assigned_employee_id: Mapped[Optional[int]] = mapped_column(
        Integer, ForeignKey("employees.id", ondelete="SET NULL"), nullable=True, index=True
    )
    notes: Mapped[Optional[str]] = mapped_column(Text, nullable=True)
    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), server_default=func.now(), nullable=False
    )
    updated_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), server_default=func.now(), onupdate=func.now(), nullable=False
    )

    assigned_employee: Mapped[Optional["Employee"]] = relationship(
        "Employee", back_populates="assigned_assets"
    )
    assignment_history: Mapped[List["AssetAssignmentHistory"]] = relationship(
        "AssetAssignmentHistory", back_populates="asset", cascade="all, delete-orphan"
    )

    __table_args__ = (
        CheckConstraint("purchase_price > 0", name="chk_asset_price_positive"),
        CheckConstraint(
            "warranty_expiry_date >= purchase_date", name="chk_warranty_after_purchase"
        ),
        CheckConstraint(
            "asset_status IN ('Available', 'Assigned', 'Under Maintenance', 'Retired')",
            name="chk_asset_status",
        ),
    )


class Subscription(Base):
    __tablename__ = "subscriptions"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, index=True)
    subscription_name: Mapped[str] = mapped_column(String(150), nullable=False)
    service_provider: Mapped[str] = mapped_column(String(150), nullable=False)
    subscription_category: Mapped[str] = mapped_column(String(60), nullable=False, index=True)
    subscription_cost: Mapped[Decimal] = mapped_column(Numeric(12, 2), nullable=False)
    billing_cycle: Mapped[str] = mapped_column(String(20), nullable=False, index=True)
    subscription_start_date: Mapped[date] = mapped_column(Date, nullable=False)
    next_renewal_date: Mapped[date] = mapped_column(Date, nullable=False, index=True)
    total_licenses: Mapped[int] = mapped_column(Integer, nullable=False)
    used_licenses: Mapped[int] = mapped_column(Integer, nullable=False, default=0)
    subscription_status: Mapped[str] = mapped_column(
        String(20), nullable=False, default="Active", index=True
    )
    auto_renewal: Mapped[bool] = mapped_column(Boolean, nullable=False, default=True)
    notes: Mapped[Optional[str]] = mapped_column(Text, nullable=True)
    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), server_default=func.now(), nullable=False
    )
    updated_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), server_default=func.now(), onupdate=func.now(), nullable=False
    )

    renewal_history: Mapped[List["SubscriptionRenewalHistory"]] = relationship(
        "SubscriptionRenewalHistory", back_populates="subscription", cascade="all, delete-orphan"
    )

    __table_args__ = (
        CheckConstraint("subscription_cost > 0", name="chk_sub_cost_positive"),
        CheckConstraint("total_licenses > 0", name="chk_total_licenses_positive"),
        CheckConstraint("used_licenses >= 0", name="chk_used_licenses_nonneg"),
        CheckConstraint("used_licenses <= total_licenses", name="chk_used_lte_total"),
        CheckConstraint(
            "next_renewal_date >= subscription_start_date", name="chk_renewal_after_start"
        ),
        CheckConstraint(
            "billing_cycle IN ('Monthly', 'Quarterly', 'Half-Yearly', 'Yearly')",
            name="chk_billing_cycle",
        ),
        CheckConstraint(
            "subscription_status IN ('Active', 'Expired', 'Cancelled')",
            name="chk_sub_status",
        ),
    )


class AssetAssignmentHistory(Base):
    __tablename__ = "asset_assignment_history"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, index=True)
    asset_id: Mapped[int] = mapped_column(
        Integer, ForeignKey("assets.id", ondelete="CASCADE"), nullable=False, index=True
    )
    employee_id: Mapped[Optional[int]] = mapped_column(
        Integer, ForeignKey("employees.id", ondelete="SET NULL"), nullable=True
    )
    action: Mapped[str] = mapped_column(String(20), nullable=False)
    action_date: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), server_default=func.now(), nullable=False
    )
    notes: Mapped[Optional[str]] = mapped_column(Text, nullable=True)

    asset: Mapped["Asset"] = relationship("Asset", back_populates="assignment_history")
    employee: Mapped[Optional["Employee"]] = relationship("Employee")


class SubscriptionRenewalHistory(Base):
    __tablename__ = "subscription_renewal_history"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, index=True)
    subscription_id: Mapped[int] = mapped_column(
        Integer, ForeignKey("subscriptions.id", ondelete="CASCADE"), nullable=False, index=True
    )
    previous_renewal_date: Mapped[date] = mapped_column(Date, nullable=False)
    new_renewal_date: Mapped[date] = mapped_column(Date, nullable=False)
    renewed_cost: Mapped[Decimal] = mapped_column(Numeric(12, 2), nullable=False)
    renewed_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), server_default=func.now(), nullable=False
    )

    subscription: Mapped["Subscription"] = relationship(
        "Subscription", back_populates="renewal_history"
    )
