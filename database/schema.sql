-- =====================================================================
-- Staff Attendance, GPS Location & Selfie Portal
-- Database Schema: logistics_attendance
-- Compatible with: MySQL 8.0+ / Community Edition
-- =====================================================================

CREATE DATABASE IF NOT EXISTS logistics_attendance
  CHARACTER SET utf8mb4
  COLLATE utf8mb4_unicode_ci;

USE logistics_attendance;

-- Drop legacy tables if they exist
SET FOREIGN_KEY_CHECKS = 0;
DROP TABLE IF EXISTS audit_logs;
DROP TABLE IF EXISTS notifications;
DROP TABLE IF EXISTS leaves;
DROP TABLE IF EXISTS tasks;
DROP TABLE IF EXISTS locations;
DROP TABLE IF EXISTS shifts;
DROP TABLE IF EXISTS holidays;
DROP TABLE IF EXISTS attendance;
DROP TABLE IF EXISTS employees;
DROP TABLE IF EXISTS users;
SET FOREIGN_KEY_CHECKS = 1;

-- 1. USERS TABLE
CREATE TABLE users (
    id INT AUTO_INCREMENT PRIMARY KEY,
    email VARCHAR(191) NOT NULL UNIQUE,
    password_hash VARCHAR(255) NOT NULL,
    role ENUM('ADMIN', 'STAFF') NOT NULL DEFAULT 'STAFF',
    is_active BOOLEAN NOT NULL DEFAULT TRUE,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    INDEX idx_users_email (email),
    INDEX idx_users_role (role)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 2. EMPLOYEES TABLE
CREATE TABLE employees (
    id INT AUTO_INCREMENT PRIMARY KEY,
    user_id INT NOT NULL UNIQUE,
    employee_code VARCHAR(50) NOT NULL UNIQUE,
    full_name VARCHAR(150) NOT NULL,
    phone VARCHAR(25) NULL,
    email VARCHAR(191) NOT NULL,
    department VARCHAR(100) NOT NULL DEFAULT 'Operations',
    designation VARCHAR(100) NOT NULL DEFAULT 'Field Executive',
    joining_date DATE NOT NULL,
    employment_type ENUM('FULL_TIME', 'PART_TIME', 'CONTRACT') NOT NULL DEFAULT 'FULL_TIME',
    status ENUM('ACTIVE', 'INACTIVE') NOT NULL DEFAULT 'ACTIVE',
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    CONSTRAINT fk_employees_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
    INDEX idx_employees_code (employee_code),
    INDEX idx_employees_status (status)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 3. ATTENDANCE TABLE
CREATE TABLE attendance (
    id INT AUTO_INCREMENT PRIMARY KEY,
    employee_id INT NOT NULL,
    attendance_date DATE NOT NULL,
    check_in_time DATETIME NULL,
    check_out_time DATETIME NULL,
    check_in_latitude DECIMAL(10, 7) NULL,
    check_in_longitude DECIMAL(10, 7) NULL,
    check_in_accuracy DECIMAL(8, 2) NULL,
    check_out_latitude DECIMAL(10, 7) NULL,
    check_out_longitude DECIMAL(10, 7) NULL,
    check_out_accuracy DECIMAL(8, 2) NULL,
    check_in_selfie VARCHAR(255) NULL,
    check_out_selfie VARCHAR(255) NULL,
    total_work_minutes INT NOT NULL DEFAULT 0,
    overtime_minutes INT NOT NULL DEFAULT 0,
    status ENUM('PRESENT', 'ABSENT', 'LEAVE', 'HALF_DAY', 'WEEK_OFF', 'HOLIDAY') NOT NULL DEFAULT 'PRESENT',
    remarks TEXT NULL,
    ot_check_in_time DATETIME NULL,
    ot_check_out_time DATETIME NULL,
    ot_check_in_latitude DECIMAL(10, 7) NULL,
    ot_check_in_longitude DECIMAL(10, 7) NULL,
    ot_check_in_accuracy DECIMAL(8, 2) NULL,
    ot_check_out_latitude DECIMAL(10, 7) NULL,
    ot_check_out_longitude DECIMAL(10, 7) NULL,
    ot_check_out_accuracy DECIMAL(8, 2) NULL,
    ot_check_in_selfie VARCHAR(255) NULL,
    ot_check_out_selfie VARCHAR(255) NULL,
    ot_work_minutes INT NOT NULL DEFAULT 0,
    ot_status VARCHAR(20) NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    CONSTRAINT fk_attendance_employee FOREIGN KEY (employee_id) REFERENCES employees(id) ON DELETE CASCADE,
    CONSTRAINT uq_employee_date UNIQUE (employee_id, attendance_date),
    INDEX idx_attendance_date (attendance_date),
    INDEX idx_attendance_status (status)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 4. ATTENDANCE OVERTIME SESSION TABLE
CREATE TABLE IF NOT EXISTS attendance_overtime (
    id INT AUTO_INCREMENT PRIMARY KEY,
    attendance_id INT NOT NULL,
    employee_id INT NOT NULL,
    overtime_date DATE NOT NULL,
    check_in_time DATETIME NOT NULL,
    check_out_time DATETIME NULL,
    check_in_latitude DECIMAL(10, 7) NULL,
    check_in_longitude DECIMAL(10, 7) NULL,
    check_in_accuracy DECIMAL(8, 2) NULL,
    check_out_latitude DECIMAL(10, 7) NULL,
    check_out_longitude DECIMAL(10, 7) NULL,
    check_out_accuracy DECIMAL(8, 2) NULL,
    check_in_selfie VARCHAR(255) NULL,
    check_out_selfie VARCHAR(255) NULL,
    duration_minutes INT NOT NULL DEFAULT 0,
    status VARCHAR(20) NOT NULL DEFAULT 'ACTIVE',
    remarks TEXT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    CONSTRAINT fk_ot_attendance FOREIGN KEY (attendance_id) REFERENCES attendance(id) ON DELETE CASCADE,
    CONSTRAINT fk_ot_employee FOREIGN KEY (employee_id) REFERENCES employees(id) ON DELETE CASCADE,
    INDEX idx_ot_emp_date (employee_id, overtime_date),
    INDEX idx_ot_attendance (attendance_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 5. SYSTEM SETTINGS TABLE
CREATE TABLE IF NOT EXISTS system_settings (
    setting_key VARCHAR(100) PRIMARY KEY,
    setting_value TEXT NOT NULL,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 6. PERSISTENT CLOUD SELFIE STORAGE TABLE
CREATE TABLE IF NOT EXISTS selfie_storage (
    filename VARCHAR(255) PRIMARY KEY,
    image_data MEDIUMBLOB NOT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 7. SALES PERSON ROLE ASSIGNMENT TABLE (ADDITIVE, BACKWARD-COMPATIBLE)
CREATE TABLE IF NOT EXISTS sales_persons (
    id INT AUTO_INCREMENT PRIMARY KEY,
    employee_id INT NOT NULL UNIQUE,
    assigned_by INT NULL,
    assigned_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT fk_sales_persons_employee FOREIGN KEY (employee_id) REFERENCES employees(id) ON DELETE CASCADE,
    INDEX idx_sales_persons_emp (employee_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 8. SALES CHECK-INS TABLE (SEPARATE FROM REGULAR ATTENDANCE)
CREATE TABLE IF NOT EXISTS sales_checkins (
    id INT AUTO_INCREMENT PRIMARY KEY,
    employee_id INT NOT NULL,
    check_in_date DATE NOT NULL,
    check_in_time DATETIME NOT NULL,
    latitude DECIMAL(10, 7) NOT NULL,
    longitude DECIMAL(10, 7) NOT NULL,
    accuracy DECIMAL(8, 2) NULL,
    photo_filename VARCHAR(255) NULL,
    location_note VARCHAR(255) NULL,
    remarks TEXT NULL,
    check_out_time DATETIME NULL,
    check_out_latitude DECIMAL(10, 7) NULL,
    check_out_longitude DECIMAL(10, 7) NULL,
    check_out_accuracy DECIMAL(8, 2) NULL,
    check_out_photo_filename VARCHAR(255) NULL,
    check_out_remarks TEXT NULL,
    duration_minutes INT NOT NULL DEFAULT 0,
    status VARCHAR(20) NOT NULL DEFAULT 'COMPLETED',
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT fk_sales_checkins_employee FOREIGN KEY (employee_id) REFERENCES employees(id) ON DELETE CASCADE,
    INDEX idx_sales_checkins_emp_date (employee_id, check_in_date),
    INDEX idx_sales_checkins_date (check_in_date),
    INDEX idx_sales_checkins_photo (photo_filename)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 9. RESIGNED / PAST EMPLOYEES METADATA TABLE (NON-DESTRUCTIVE ARCHIVE)
CREATE TABLE IF NOT EXISTS resigned_employees (
    id INT AUTO_INCREMENT PRIMARY KEY,
    employee_id INT NOT NULL UNIQUE,
    resigned_date DATE NOT NULL,
    reason VARCHAR(255) NULL,
    marked_by INT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT fk_resigned_employees_employee FOREIGN KEY (employee_id) REFERENCES employees(id) ON DELETE CASCADE,
    INDEX idx_resigned_employees_emp (employee_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;


