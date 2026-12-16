from typing import List, Literal, Optional

from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy import asc, desc, func, or_
from sqlalchemy.orm import Session, joinedload

from app.database import get_db
from app.models import Asset, AssetAssignmentHistory, Employee
from app.schemas import (
    AssetAssignRequest,
    AssetCreate,
    AssetDetailOut,
    AssetHistoryOut,
    AssetOut,
    AssetUnassignRequest,
    AssetUpdate,
)
from app.services.business_logic import get_today_ist, is_within_next_30_days

router = APIRouter(prefix="/assets", tags=["IT Assets"])


def serialize_asset(asset: Asset) -> AssetOut:
    today_ist = get_today_ist()
    expiring_soon = asset.asset_status != "Retired" and is_within_next_30_days(
        asset.warranty_expiry_date, today_ist
    )
    return AssetOut(
        id=asset.id,
        asset_code=asset.asset_code,
        asset_name=asset.asset_name,
        asset_category=asset.asset_category,
        brand=asset.brand,
        model=asset.model,
        serial_number=asset.serial_number,
        purchase_date=asset.purchase_date,
        purchase_price=asset.purchase_price,
        warranty_expiry_date=asset.warranty_expiry_date,
        asset_status=asset.asset_status,
        assigned_employee_id=asset.assigned_employee_id,
        assigned_employee=asset.assigned_employee,
        notes=asset.notes,
        warranty_expiring_soon=expiring_soon,
        created_at=asset.created_at,
        updated_at=asset.updated_at,
    )


@router.post("", response_model=AssetOut, status_code=status.HTTP_201_CREATED)
def create_asset(payload: AssetCreate, db: Session = Depends(get_db)):
    asset_code = payload.asset_code.strip()
    if db.query(Asset).filter(func.lower(Asset.asset_code) == asset_code.lower()).first():
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail=f"Asset ID '{asset_code}' already exists.",
        )

    asset = Asset(
        asset_code=asset_code,
        asset_name=payload.asset_name.strip(),
        asset_category=payload.asset_category,
        brand=payload.brand.strip(),
        model=payload.model.strip(),
        serial_number=payload.serial_number.strip(),
        purchase_date=payload.purchase_date,
        purchase_price=payload.purchase_price,
        warranty_expiry_date=payload.warranty_expiry_date,
        asset_status="Available",
        assigned_employee_id=None,
        notes=payload.notes.strip() if payload.notes else None,
    )
    db.add(asset)
    db.commit()
    db.refresh(asset)
    return serialize_asset(asset)


@router.get("", response_model=List[AssetOut])
def list_assets(
    category: Optional[str] = Query(None, description="Filter by asset category"),
    asset_status: Optional[str] = Query(None, alias="status", description="Filter by asset status"),
    assigned_employee_id: Optional[int] = Query(
        None, description="Filter by assigned employee primary key ID"
    ),
    search: Optional[str] = Query(
        None, description="Search by asset name, asset ID, or serial number"
    ),
    sort_by: Optional[Literal["purchase_price", "purchase_date", "created_at"]] = Query(
        "created_at", description="Sort field"
    ),
    sort_order: Optional[Literal["asc", "desc"]] = Query("desc", description="Sort direction"),
    db: Session = Depends(get_db),
):
    query = db.query(Asset).options(joinedload(Asset.assigned_employee))

    if category:
        query = query.filter(Asset.asset_category == category)
    if asset_status:
        query = query.filter(Asset.asset_status == asset_status)
    if assigned_employee_id is not None:
        query = query.filter(Asset.assigned_employee_id == assigned_employee_id)
    if search:
        term = f"%{search.strip()}%"
        query = query.filter(
            or_(
                Asset.asset_name.ilike(term),
                Asset.asset_code.ilike(term),
                Asset.serial_number.ilike(term),
            )
        )

    sort_col_map = {
        "purchase_price": Asset.purchase_price,
        "purchase_date": Asset.purchase_date,
        "created_at": Asset.created_at,
    }
    sort_col = sort_col_map.get(sort_by or "created_at", Asset.created_at)
    order_fn = asc if sort_order == "asc" else desc
    assets = query.order_by(order_fn(sort_col), Asset.id.desc()).all()
    return [serialize_asset(a) for a in assets]


@router.get("/{asset_pk}", response_model=AssetDetailOut)
def get_asset(asset_pk: int, db: Session = Depends(get_db)):
    asset = (
        db.query(Asset)
        .options(
            joinedload(Asset.assigned_employee),
            joinedload(Asset.assignment_history).joinedload(AssetAssignmentHistory.employee),
        )
        .filter(Asset.id == asset_pk)
        .first()
    )
    if not asset:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Asset with id {asset_pk} not found.",
        )

    base = serialize_asset(asset)
    history = [
        AssetHistoryOut(
            id=h.id,
            asset_id=h.asset_id,
            employee_id=h.employee_id,
            employee_name=h.employee.employee_name if h.employee else None,
            action=h.action,
            action_date=h.action_date,
            notes=h.notes,
        )
        for h in sorted(asset.assignment_history, key=lambda x: x.action_date, reverse=True)
    ]
    return AssetDetailOut(**base.model_dump(), assignment_history=history)


@router.patch("/{asset_pk}", response_model=AssetOut)
def update_asset(asset_pk: int, payload: AssetUpdate, db: Session = Depends(get_db)):
    asset = (
        db.query(Asset)
        .options(joinedload(Asset.assigned_employee))
        .filter(Asset.id == asset_pk)
        .first()
    )
    if not asset:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Asset with id {asset_pk} not found.",
        )

    if payload.asset_code is not None:
        new_code = payload.asset_code.strip()
        existing = (
            db.query(Asset)
            .filter(func.lower(Asset.asset_code) == new_code.lower(), Asset.id != asset_pk)
            .first()
        )
        if existing:
            raise HTTPException(
                status_code=status.HTTP_409_CONFLICT,
                detail=f"Asset ID '{new_code}' already exists.",
            )
        asset.asset_code = new_code

    new_purchase_date = payload.purchase_date or asset.purchase_date
    new_warranty_date = payload.warranty_expiry_date or asset.warranty_expiry_date
    if new_warranty_date < new_purchase_date:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Warranty expiry date cannot be earlier than the purchase date.",
        )

    if payload.asset_status is not None:
        if payload.asset_status in ("Under Maintenance", "Retired") and asset.assigned_employee_id:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Cannot mark an assigned asset as Under Maintenance or Retired. Unassign it first.",
            )
        if payload.asset_status == "Assigned" and not asset.assigned_employee_id:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Use the assign endpoint to assign an asset to an employee.",
            )
        if payload.asset_status == "Available" and asset.assigned_employee_id:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Use the unassign endpoint to make an assigned asset available.",
            )
        asset.asset_status = payload.asset_status

    if payload.asset_name is not None:
        asset.asset_name = payload.asset_name.strip()
    if payload.asset_category is not None:
        asset.asset_category = payload.asset_category
    if payload.brand is not None:
        asset.brand = payload.brand.strip()
    if payload.model is not None:
        asset.model = payload.model.strip()
    if payload.serial_number is not None:
        asset.serial_number = payload.serial_number.strip()
    if payload.purchase_date is not None:
        asset.purchase_date = payload.purchase_date
    if payload.purchase_price is not None:
        asset.purchase_price = payload.purchase_price
    if payload.warranty_expiry_date is not None:
        asset.warranty_expiry_date = payload.warranty_expiry_date
    if payload.notes is not None:
        asset.notes = payload.notes.strip() if payload.notes else None

    db.commit()
    db.refresh(asset)
    return serialize_asset(asset)


@router.post("/{asset_pk}/assign", response_model=AssetOut)
def assign_asset(asset_pk: int, payload: AssetAssignRequest, db: Session = Depends(get_db)):
    asset = (
        db.query(Asset)
        .options(joinedload(Asset.assigned_employee))
        .filter(Asset.id == asset_pk)
        .first()
    )
    if not asset:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Asset with id {asset_pk} not found.",
        )

    if asset.asset_status in ("Under Maintenance", "Retired"):
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Assets with status '{asset.asset_status}' cannot be assigned.",
        )
    if asset.asset_status == "Assigned" or asset.assigned_employee_id is not None:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Asset is already assigned to an employee. Unassign it first.",
        )

    employee = db.query(Employee).filter(Employee.id == payload.employee_id).first()
    if not employee:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Employee with id {payload.employee_id} not found.",
        )
    if employee.employment_status != "Active":
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Only active employees can receive new IT asset assignments.",
        )

    asset.assigned_employee_id = employee.id
    asset.asset_status = "Assigned"
    db.add(
        AssetAssignmentHistory(
            asset_id=asset.id,
            employee_id=employee.id,
            action="Assigned",
            notes=payload.notes.strip() if payload.notes else None,
        )
    )
    db.commit()
    db.refresh(asset)
    return serialize_asset(asset)


@router.post("/{asset_pk}/unassign", response_model=AssetOut)
def unassign_asset(
    asset_pk: int,
    payload: Optional[AssetUnassignRequest] = None,
    db: Session = Depends(get_db),
):
    asset = (
        db.query(Asset)
        .options(joinedload(Asset.assigned_employee))
        .filter(Asset.id == asset_pk)
        .first()
    )
    if not asset:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Asset with id {asset_pk} not found.",
        )

    if asset.asset_status != "Assigned" and asset.assigned_employee_id is None:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Asset is not currently assigned to any employee.",
        )

    prev_emp_id = asset.assigned_employee_id
    asset.assigned_employee_id = None
    asset.asset_status = "Available"
    db.add(
        AssetAssignmentHistory(
            asset_id=asset.id,
            employee_id=prev_emp_id,
            action="Unassigned",
            notes=payload.notes.strip() if payload and payload.notes else None,
        )
    )
    db.commit()
    db.refresh(asset)
    return serialize_asset(asset)
