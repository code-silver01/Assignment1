-- TechOps Hub - PostgreSQL Database Schema
-- Internal Technology Management Platform

-- Drop tables if re-initializing (in reverse dependency order)
DROP TABLE IF EXISTS subscription_renewal_history CASCADE;
DROP TABLE IF EXISTS asset_assignment_history CASCADE;
DROP TABLE IF EXISTS subscriptions CASCADE;
DROP TABLE IF EXISTS assets CASCADE;
DROP TABLE IF EXISTS employees CASCADE;

-- 1. Employees Table
CREATE TABLE employees (
    id SERIAL PRIMARY KEY,
    employee_id VARCHAR(50) NOT NULL UNIQUE,
    employee_name VARCHAR(150) NOT NULL,
    email VARCHAR(255) NOT NULL UNIQUE,
    department VARCHAR(100) NOT NULL,
    employment_status VARCHAR(20) NOT NULL DEFAULT 'Active'
        CHECK (employment_status IN ('Active', 'Inactive')),
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_employees_department ON employees(department);
CREATE INDEX idx_employees_status ON employees(employment_status);

-- 2. IT Assets Table
CREATE TABLE assets (
    id SERIAL PRIMARY KEY,
    asset_code VARCHAR(50) NOT NULL UNIQUE,
    asset_name VARCHAR(150) NOT NULL,
    asset_category VARCHAR(50) NOT NULL
        CHECK (asset_category IN (
            'Laptop',
            'Desktop',
            'Mobile Phone',
            'Monitor',
            'Networking Equipment',
            'Accessories',
            'Other'
        )),
    brand VARCHAR(100) NOT NULL,
    model VARCHAR(100) NOT NULL,
    serial_number VARCHAR(120) NOT NULL,
    purchase_date DATE NOT NULL,
    purchase_price NUMERIC(12, 2) NOT NULL CHECK (purchase_price > 0),
    warranty_expiry_date DATE NOT NULL,
    asset_status VARCHAR(30) NOT NULL DEFAULT 'Available'
        CHECK (asset_status IN ('Available', 'Assigned', 'Under Maintenance', 'Retired')),
    assigned_employee_id INTEGER NULL REFERENCES employees(id) ON DELETE SET NULL,
    notes TEXT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    CONSTRAINT chk_warranty_after_purchase CHECK (warranty_expiry_date >= purchase_date)
);

CREATE INDEX idx_assets_category ON assets(asset_category);
CREATE INDEX idx_assets_status ON assets(asset_status);
CREATE INDEX idx_assets_assigned_employee ON assets(assigned_employee_id);
CREATE INDEX idx_assets_warranty_expiry ON assets(warranty_expiry_date);
CREATE INDEX idx_assets_serial_number ON assets(serial_number);

-- 3. Software Subscriptions Table
CREATE TABLE subscriptions (
    id SERIAL PRIMARY KEY,
    subscription_name VARCHAR(150) NOT NULL,
    service_provider VARCHAR(150) NOT NULL,
    subscription_category VARCHAR(60) NOT NULL
        CHECK (subscription_category IN (
            'Productivity Software',
            'Cloud Infrastructure',
            'Artificial Intelligence',
            'Developer Tools',
            'Security',
            'Domain and Hosting',
            'Communication',
            'Other'
        )),
    subscription_cost NUMERIC(12, 2) NOT NULL CHECK (subscription_cost > 0),
    billing_cycle VARCHAR(20) NOT NULL
        CHECK (billing_cycle IN ('Monthly', 'Quarterly', 'Half-Yearly', 'Yearly')),
    subscription_start_date DATE NOT NULL,
    next_renewal_date DATE NOT NULL,
    total_licenses INTEGER NOT NULL CHECK (total_licenses > 0),
    used_licenses INTEGER NOT NULL DEFAULT 0 CHECK (used_licenses >= 0),
    subscription_status VARCHAR(20) NOT NULL DEFAULT 'Active'
        CHECK (subscription_status IN ('Active', 'Expired', 'Cancelled')),
    auto_renewal BOOLEAN NOT NULL DEFAULT TRUE,
    notes TEXT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    CONSTRAINT chk_used_licenses_lte_total CHECK (used_licenses <= total_licenses),
    CONSTRAINT chk_renewal_after_start CHECK (next_renewal_date >= subscription_start_date)
);

CREATE INDEX idx_subscriptions_category ON subscriptions(subscription_category);
CREATE INDEX idx_subscriptions_status ON subscriptions(subscription_status);
CREATE INDEX idx_subscriptions_billing_cycle ON subscriptions(billing_cycle);
CREATE INDEX idx_subscriptions_next_renewal ON subscriptions(next_renewal_date);

-- 4. Bonus: Asset Assignment History Table (Audit Trail)
CREATE TABLE asset_assignment_history (
    id SERIAL PRIMARY KEY,
    asset_id INTEGER NOT NULL REFERENCES assets(id) ON DELETE CASCADE,
    employee_id INTEGER NULL REFERENCES employees(id) ON DELETE SET NULL,
    action VARCHAR(20) NOT NULL CHECK (action IN ('Assigned', 'Unassigned')),
    action_date TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    notes TEXT NULL
);

CREATE INDEX idx_asset_history_asset_id ON asset_assignment_history(asset_id);

-- 5. Bonus: Subscription Renewal History Table (Audit Trail)
CREATE TABLE subscription_renewal_history (
    id SERIAL PRIMARY KEY,
    subscription_id INTEGER NOT NULL REFERENCES subscriptions(id) ON DELETE CASCADE,
    previous_renewal_date DATE NOT NULL,
    new_renewal_date DATE NOT NULL,
    renewed_cost NUMERIC(12, 2) NOT NULL,
    renewed_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_sub_history_sub_id ON subscription_renewal_history(subscription_id);
