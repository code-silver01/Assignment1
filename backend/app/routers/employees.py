from typing import List, Optional

from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy import func, or_
from sqlalchemy.orm import Session

from app.database import get_db
from app.models import Asset, Employee
from app.schemas import EmployeeCreate, EmployeeOut, EmployeeUpdate

router = APIRouter(prefix="/employees", tags=["Employees"])


def _serialize_employee(emp: Employee, db: Session) -> EmployeeOut:
    assigned_count = (
        db.query(func.count(Asset.id))
        .filter(Asset.assigned_employee_id == emp.id)
        .scalar()
        or 0
    )
    return EmployeeOut(
        id=emp.id,
        employee_id=emp.employee_id,
        employee_name=emp.employee_name,
        email=emp.email,
        department=emp.department,
        employment_status=emp.employment_status,
        created_at=emp.created_at,
        updated_at=emp.updated_at,
        assigned_assets_count=assigned_count,
    )


@router.post("", response_model=EmployeeOut, status_code=status.HTTP_201_CREATED)
def create_employee(payload: EmployeeCreate, db: Session = Depends(get_db)):
    emp_code = payload.employee_id.strip()
    email = payload.email.strip().lower()

    if db.query(Employee).filter(func.lower(Employee.employee_id) == emp_code.lower()).first():
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail=f"Employee ID '{emp_code}' already exists.",
        )

    if db.query(Employee).filter(func.lower(Employee.email) == email).first():
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail=f"Email '{email}' is already registered to another employee.",
        )

    employee = Employee(
        employee_id=emp_code,
        employee_name=payload.employee_name.strip(),
        email=email,
        department=payload.department.strip(),
        employment_status=payload.employment_status,
    )
    db.add(employee)
    db.commit()
    db.refresh(employee)
    return _serialize_employee(employee, db)


@router.get("", response_model=List[EmployeeOut])
def list_employees(
    department: Optional[str] = Query(None, description="Filter by department"),
    employment_status: Optional[str] = Query(
        None, alias="status", description="Filter by employment status (Active, Inactive)"
    ),
    search: Optional[str] = Query(None, description="Search by name, employee ID, or email"),
    db: Session = Depends(get_db),
):
    query = db.query(Employee)

    if department:
        query = query.filter(func.lower(Employee.department) == department.strip().lower())
    if employment_status:
        query = query.filter(Employee.employment_status == employment_status)
    if search:
        term = f"%{search.strip()}%"
        query = query.filter(
            or_(
                Employee.employee_name.ilike(term),
                Employee.employee_id.ilike(term),
                Employee.email.ilike(term),
            )
        )

    employees = query.order_by(Employee.employee_name.asc()).all()
    return [_serialize_employee(emp, db) for emp in employees]


@router.get("/{employee_pk}", response_model=EmployeeOut)
def get_employee(employee_pk: int, db: Session = Depends(get_db)):
    employee = db.query(Employee).filter(Employee.id == employee_pk).first()
    if not employee:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Employee with id {employee_pk} not found.",
        )
    return _serialize_employee(employee, db)


@router.patch("/{employee_pk}", response_model=EmployeeOut)
def update_employee(employee_pk: int, payload: EmployeeUpdate, db: Session = Depends(get_db)):
    employee = db.query(Employee).filter(Employee.id == employee_pk).first()
    if not employee:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Employee with id {employee_pk} not found.",
        )

    if payload.employee_id is not None:
        new_code = payload.employee_id.strip()
        existing = (
            db.query(Employee)
            .filter(func.lower(Employee.employee_id) == new_code.lower(), Employee.id != employee_pk)
            .first()
        )
        if existing:
            raise HTTPException(
                status_code=status.HTTP_409_CONFLICT,
                detail=f"Employee ID '{new_code}' already exists.",
            )
        employee.employee_id = new_code

    if payload.email is not None:
        new_email = payload.email.strip().lower()
        existing = (
            db.query(Employee)
            .filter(func.lower(Employee.email) == new_email, Employee.id != employee_pk)
            .first()
        )
        if existing:
            raise HTTPException(
                status_code=status.HTTP_409_CONFLICT,
                detail=f"Email '{new_email}' is already registered to another employee.",
            )
        employee.email = new_email

    if payload.employee_name is not None:
        employee.employee_name = payload.employee_name.strip()
    if payload.department is not None:
        employee.department = payload.department.strip()
    if payload.employment_status is not None:
        employee.employment_status = payload.employment_status

    db.commit()
    db.refresh(employee)
    return _serialize_employee(employee, db)
