-- TechOps Hub - Sample Seed Data (Fictional Data Only)
-- Monetary values are in Indian Rupees (INR)
-- Relative dates ensure upcoming 30-day renewals and warranty expiries are always testable.

-- 1. Seed Employees (7 employees across departments, 6 Active, 1 Inactive)
INSERT INTO employees (employee_id, employee_name, email, department, employment_status) VALUES
('EMP-1001', 'Aarav Sharma', 'aarav.sharma@techopshub.example', 'Engineering', 'Active'),
('EMP-1002', 'Priya Nair', 'priya.nair@techopshub.example', 'Product', 'Active'),
('EMP-1003', 'Rohan Verma', 'rohan.verma@techopshub.example', 'Engineering', 'Active'),
('EMP-1004', 'Ananya Iyer', 'ananya.iyer@techopshub.example', 'Design', 'Active'),
('EMP-1005', 'Vikram Patel', 'vikram.patel@techopshub.example', 'Finance', 'Active'),
('EMP-1006', 'Sneha Kulkarni', 'sneha.kulkarni@techopshub.example', 'Operations', 'Active'),
('EMP-1007', 'Kabir Mehta', 'kabir.mehta@techopshub.example', 'Engineering', 'Inactive');

-- 2. Seed IT Assets (12 assets across all categories & statuses)
INSERT INTO assets (
    asset_code, asset_name, asset_category, brand, model, serial_number,
    purchase_date, purchase_price, warranty_expiry_date, asset_status, assigned_employee_id, notes
) VALUES
('AST-2001', 'MacBook Pro 16 M3', 'Laptop', 'Apple', 'MacBook Pro 16', 'SN-APPL-90121',
 CURRENT_DATE - INTERVAL '350 days', 245000.00, CURRENT_DATE + INTERVAL '15 days', 'Assigned', 1, 'Primary engineering workstation'),
('AST-2002', 'ThinkPad X1 Carbon Gen 11', 'Laptop', 'Lenovo', 'ThinkPad X1 Carbon', 'SN-LNV-88210',
 CURRENT_DATE - INTERVAL '340 days', 148000.00, CURRENT_DATE + INTERVAL '25 days', 'Assigned', 2, 'Product management laptop'),
('AST-2003', 'MacBook Air M2', 'Laptop', 'Apple', 'MacBook Air 13', 'SN-APPL-77102',
 CURRENT_DATE - INTERVAL '180 days', 114900.00, CURRENT_DATE + INTERVAL '185 days', 'Available', NULL, 'Ready in IT stockroom'),
('AST-2004', 'Dell Precision 3660 Tower', 'Desktop', 'Dell', 'Precision 3660', 'SN-DELL-44519',
 CURRENT_DATE - INTERVAL '400 days', 162000.00, CURRENT_DATE + INTERVAL '330 days', 'Assigned', 3, 'Build & ML workstation'),
('AST-2005', 'iPhone 15 Pro', 'Mobile Phone', 'Apple', 'iPhone 15 Pro 256GB', 'SN-IPH-66320',
 CURRENT_DATE - INTERVAL '200 days', 134900.00, CURRENT_DATE + INTERVAL '165 days', 'Assigned', 6, 'Operations on-call device'),
('AST-2006', 'Dell UltraSharp 27 4K', 'Monitor', 'Dell', 'U2723QE', 'SN-MON-33109',
 CURRENT_DATE - INTERVAL '355 days', 54000.00, CURRENT_DATE + INTERVAL '10 days', 'Assigned', 4, 'Color-calibrated design monitor'),
('AST-2007', 'LG DualUp Ergo 28', 'Monitor', 'LG', '28MQ780', 'SN-LG-29018',
 CURRENT_DATE - INTERVAL '120 days', 49500.00, CURRENT_DATE + INTERVAL '245 days', 'Available', NULL, 'Spare monitor in Mumbai office'),
('AST-2008', 'Cisco Meraki MX68', 'Networking Equipment', 'Cisco', 'MX68W', 'SN-CSC-11890',
 CURRENT_DATE - INTERVAL '500 days', 89000.00, CURRENT_DATE + INTERVAL '595 days', 'Assigned', 6, 'Branch office security appliance'),
('AST-2009', 'Logitech MX Master 3S Kit', 'Accessories', 'Logitech', 'MX Master 3S + Keys', 'SN-LOG-55012',
 CURRENT_DATE - INTERVAL '90 days', 19500.00, CURRENT_DATE + INTERVAL '275 days', 'Available', NULL, 'Unopened peripheral kit'),
('AST-2010', 'HP EliteBook 840 G9', 'Laptop', 'HP', 'EliteBook 840', 'SN-HP-70231',
 CURRENT_DATE - INTERVAL '600 days', 118000.00, CURRENT_DATE + INTERVAL '130 days', 'Under Maintenance', NULL, 'Battery replacement in progress'),
('AST-2011', 'Ubiquiti UniFi Switch 24', 'Networking Equipment', 'Ubiquiti', 'USW-24-POE', 'SN-UBQ-40911',
 CURRENT_DATE - INTERVAL '345 days', 42000.00, CURRENT_DATE + INTERVAL '20 days', 'Available', NULL, 'Core rack spare switch'),
('AST-2012', 'Dell Latitude 5410', 'Laptop', 'Dell', 'Latitude 5410', 'SN-DELL-10044',
 CURRENT_DATE - INTERVAL '1460 days', 82000.00, CURRENT_DATE - INTERVAL '365 days', 'Retired', NULL, 'Decommissioned after 4-year lifecycle');

-- 3. Seed Software Subscriptions (10 subscriptions across billing cycles & categories)
INSERT INTO subscriptions (
    subscription_name, service_provider, subscription_category, subscription_cost,
    billing_cycle, subscription_start_date, next_renewal_date, total_licenses,
    used_licenses, subscription_status, auto_renewal, notes
) VALUES
('Google Workspace Business', 'Google', 'Productivity Software', 18000.00,
 'Monthly', CURRENT_DATE - INTERVAL '180 days', CURRENT_DATE + INTERVAL '8 days', 30,
 26, 'Active', TRUE, 'Company email, Drive, and Meet'),
('GitHub Enterprise Cloud', 'GitHub', 'Developer Tools', 144000.00,
 'Yearly', CURRENT_DATE - INTERVAL '340 days', CURRENT_DATE + INTERVAL '25 days', 25,
 22, 'Active', TRUE, 'Source control and CI/CD runners'),
('AWS Production Hosting', 'Amazon Web Services', 'Cloud Infrastructure', 120000.00,
 'Quarterly', CURRENT_DATE - INTERVAL '75 days', CURRENT_DATE + INTERVAL '15 days', 10,
 8, 'Active', TRUE, 'Production EKS and RDS cluster'),
('OpenAI API Team', 'OpenAI', 'Artificial Intelligence', 25000.00,
 'Monthly', CURRENT_DATE - INTERVAL '40 days', CURRENT_DATE + INTERVAL '20 days', 20,
 7, 'Active', TRUE, 'Internal copilot & automation APIs (low utilization)'),
('Figma Organization', 'Figma', 'Productivity Software', 60000.00,
 'Half-Yearly', CURRENT_DATE - INTERVAL '140 days', CURRENT_DATE + INTERVAL '40 days', 15,
 6, 'Active', TRUE, 'Design system & prototyping seats'),
('CrowdStrike Falcon Pro', 'CrowdStrike', 'Security', 96000.00,
 'Yearly', CURRENT_DATE - INTERVAL '200 days', CURRENT_DATE + INTERVAL '165 days', 40,
 34, 'Active', TRUE, 'Endpoint detection & response'),
('Cloudflare Business DNS', 'Cloudflare', 'Domain and Hosting', 16500.00,
 'Monthly', CURRENT_DATE - INTERVAL '90 days', CURRENT_DATE + INTERVAL '5 days', 5,
 5, 'Active', TRUE, 'DNS, WAF, and SSL edge protection'),
('Slack Pro', 'Salesforce', 'Communication', 36000.00,
 'Quarterly', CURRENT_DATE - INTERVAL '60 days', CURRENT_DATE + INTERVAL '30 days', 40,
 15, 'Active', FALSE, 'Team messaging workspace (review unused seats)'),
('JetBrains All Products', 'JetBrains', 'Developer Tools', 48000.00,
 'Yearly', CURRENT_DATE - INTERVAL '400 days', CURRENT_DATE - INTERVAL '35 days', 10,
 4, 'Expired', FALSE, 'Legacy IDE licenses not renewed'),
('Zoom Workplace Pro', 'Zoom', 'Communication', 12000.00,
 'Monthly', CURRENT_DATE - INTERVAL '150 days', CURRENT_DATE + INTERVAL '12 days', 12,
 2, 'Cancelled', FALSE, 'Replaced by Google Meet');

-- 4. Seed Initial Assignment History for currently assigned assets
INSERT INTO asset_assignment_history (asset_id, employee_id, action, notes) VALUES
(1, 1, 'Assigned', 'Initial onboarding assignment'),
(2, 2, 'Assigned', 'Initial onboarding assignment'),
(4, 3, 'Assigned', 'Engineering desktop allocation'),
(5, 6, 'Assigned', 'On-call phone allocation'),
(6, 4, 'Assigned', 'Design studio monitor allocation'),
(8, 6, 'Assigned', 'Network admin custodian');
