-- ==========================================================================
-- RGCET Document E-Request Handling System
-- MySQL Database Schema & Seed Data
-- Import this file via phpMyAdmin (http://localhost/phpmyadmin)
-- ==========================================================================

CREATE DATABASE IF NOT EXISTS `rgcet_erequest`
  CHARACTER SET utf8mb4
  COLLATE utf8mb4_unicode_ci;

USE `rgcet_erequest`;

-- --------------------------------------------------------------------------
-- Table 1: users
-- Stores Students, Department HOD/Admin, and Principal accounts
-- --------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS `users` (
  `id` INT(11) NOT NULL AUTO_INCREMENT,
  `register_no` VARCHAR(30) NOT NULL,
  `full_name` VARCHAR(100) NOT NULL,
  `title` VARCHAR(100) DEFAULT NULL,
  `role` ENUM('student', 'hod_admin', 'principal_admin') NOT NULL DEFAULT 'student',
  `email` VARCHAR(100) NOT NULL,
  `mobile` VARCHAR(20) NOT NULL DEFAULT '',
  `department` VARCHAR(100) NOT NULL DEFAULT 'Computer Science & Engineering',
  `batch` VARCHAR(30) NOT NULL DEFAULT '2020-2024',
  `password_hash` VARCHAR(255) NOT NULL,
  `registered_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uniq_register_no` (`register_no`),
  UNIQUE KEY `uniq_email` (`email`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- --------------------------------------------------------------------------
-- Table 2: document_requests
-- Stores all student document applications and approval statuses
-- --------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS `document_requests` (
  `id` INT(11) NOT NULL AUTO_INCREMENT,
  `request_code` VARCHAR(30) NOT NULL,
  `reg_no` VARCHAR(30) NOT NULL,
  `student_name` VARCHAR(100) NOT NULL,
  `department` VARCHAR(100) NOT NULL,
  `batch` VARCHAR(30) NOT NULL DEFAULT '2020-2024',
  `year_of_passing` VARCHAR(10) NOT NULL,
  `document_type` VARCHAR(100) NOT NULL,
  `copies` INT(11) NOT NULL DEFAULT 1,
  `reason` TEXT NOT NULL,
  `delivery_method` VARCHAR(50) NOT NULL,
  `postal_address` TEXT DEFAULT NULL,
  `current_status` VARCHAR(50) NOT NULL DEFAULT 'Pending HOD Verification',
  `hod_status` VARCHAR(50) NOT NULL DEFAULT 'Pending',
  `office_status` VARCHAR(50) NOT NULL DEFAULT 'Pending',
  `principal_status` VARCHAR(50) NOT NULL DEFAULT 'Pending',
  `hod_remarks` TEXT DEFAULT NULL,
  `office_remarks` TEXT DEFAULT NULL,
  `principal_remarks` TEXT DEFAULT NULL,
  `rejection_reason` TEXT DEFAULT NULL,
  `rejected_by` VARCHAR(50) DEFAULT NULL,
  `request_date` DATE NOT NULL,
  `created_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uniq_request_code` (`request_code`),
  KEY `idx_reg_no` (`reg_no`),
  KEY `idx_current_status` (`current_status`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- --------------------------------------------------------------------------
-- Table 3: request_timeline
-- Tracks step-by-step approval workflow timeline for each request
-- --------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS `request_timeline` (
  `id` INT(11) NOT NULL AUTO_INCREMENT,
  `request_code` VARCHAR(30) NOT NULL,
  `step_order` INT(11) NOT NULL,
  `title` VARCHAR(120) NOT NULL,
  `step_date` VARCHAR(100) NOT NULL,
  `status` VARCHAR(30) NOT NULL,
  `remarks` TEXT DEFAULT NULL,
  PRIMARY KEY (`id`),
  KEY `idx_timeline_request` (`request_code`),
  CONSTRAINT `fk_timeline_request`
    FOREIGN KEY (`request_code`) REFERENCES `document_requests` (`request_code`)
    ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- --------------------------------------------------------------------------
-- Table 4: notifications
-- Stores user-specific application status notifications
-- --------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS `notifications` (
  `id` INT(11) NOT NULL AUTO_INCREMENT,
  `notif_code` VARCHAR(60) NOT NULL,
  `user_id` VARCHAR(50) NOT NULL,
  `title` VARCHAR(150) NOT NULL,
  `message` TEXT NOT NULL,
  `type` VARCHAR(20) NOT NULL DEFAULT 'info',
  `is_read` TINYINT(1) NOT NULL DEFAULT 0,
  `created_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uniq_notif_code` (`notif_code`),
  KEY `idx_notif_user` (`user_id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- --------------------------------------------------------------------------
-- Seed Data: Users
-- Note: config/db.php automatically hashes demo passwords using PHP
-- password_hash() on first run/login (bcrypt).
-- --------------------------------------------------------------------------
INSERT IGNORE INTO `users`
  (`register_no`, `full_name`, `title`, `role`, `email`, `mobile`, `department`, `batch`, `password_hash`, `registered_at`)
VALUES
  ('2021CSE045', 'Ramesh Kumar', NULL, 'student', 'ramesh.k@rgcet.edu.in', '9876543210', 'Computer Science & Engineering', '2020-2024', 'password123', DATE_SUB(NOW(), INTERVAL 30 DAY)),
  ('2021ECE012', 'Priya Dharshini', NULL, 'student', 'priya.ece@rgcet.edu.in', '9123456780', 'Electronics & Communication', '2020-2024', 'password123', DATE_SUB(NOW(), INTERVAL 15 DAY)),
  ('hod', 'Department HOD', 'Head of Department (HOD)', 'hod_admin', 'hod@rgcet.edu.in', '9000000001', 'Administration', 'Staff', 'hod123', NOW()),
  ('admin', 'Department HOD', 'Head of Department (HOD)', 'hod_admin', 'admin@rgcet.edu.in', '9000000002', 'Administration', 'Staff', 'admin123', NOW()),
  ('office', 'Department HOD', 'Head of Department (HOD)', 'hod_admin', 'office@rgcet.edu.in', '9000000003', 'Administration', 'Staff', 'office123', NOW()),
  ('principal', 'Dr. Principal', 'College Principal & COE', 'principal_admin', 'principal@rgcet.edu.in', '9000000004', 'Executive Office', 'Staff', 'principal123', NOW());

-- --------------------------------------------------------------------------
-- Seed Data: Document Requests
-- --------------------------------------------------------------------------
INSERT IGNORE INTO `document_requests`
  (`request_code`, `reg_no`, `student_name`, `department`, `batch`, `year_of_passing`, `document_type`, `copies`, `reason`, `delivery_method`, `postal_address`, `current_status`, `hod_status`, `office_status`, `principal_status`, `hod_remarks`, `office_remarks`, `principal_remarks`, `rejection_reason`, `rejected_by`, `request_date`)
VALUES
  ('REQ1001', '2021CSE045', 'Ramesh Kumar', 'Computer Science & Engineering', '2020-2024', '2024', 'Provisional Certificate', 1, 'Required for Higher Education Admission (M.Tech)', 'Postal Service', 'No. 12, Gandhi Street, Lawspet, Puducherry - 605008', 'Pending HOD Verification', 'Pending', 'Pending', 'Pending', '', '', '', '', '', DATE_SUB(CURDATE(), INTERVAL 2 DAY)),
  ('REQ1002', '2021CSE045', 'Ramesh Kumar', 'Computer Science & Engineering', '2020-2024', '2024', 'Consolidated Marksheet', 2, 'Job Verification at TCS Innovation Lab', 'Collect in College', '', 'Document Ready', 'Verified & Forwarded', 'Verified & Forwarded', 'Approved', 'Academic records verified by CSE HOD. Clearance confirmed.', 'Academic records verified by CSE HOD.', 'Approved for official certificate issue.', '', '', DATE_SUB(CURDATE(), INTERVAL 5 DAY)),
  ('REQ1003', '2021ECE012', 'Priya Dharshini', 'Electronics & Communication', '2020-2024', '2024', 'Marksheet', 1, 'Passport Verification', 'Collect in College', '', 'Rejected by HOD', 'Rejected', 'Rejected', 'Pending', 'Department lab dues pending.', 'Department lab dues pending.', '', 'Department lab dues pending. Please contact ECE HOD office.', 'Department HOD', DATE_SUB(CURDATE(), INTERVAL 7 DAY));

-- --------------------------------------------------------------------------
-- Seed Data: Request Timeline
-- --------------------------------------------------------------------------
DELETE FROM `request_timeline` WHERE `request_code` IN ('REQ1001', 'REQ1002', 'REQ1003');

INSERT INTO `request_timeline` (`request_code`, `step_order`, `title`, `step_date`, `status`, `remarks`) VALUES
  ('REQ1001', 1, 'Request Submitted', DATE_FORMAT(DATE_SUB(NOW(), INTERVAL 2 DAY), '%d/%m/%Y, %h:%i:%s %p'), 'completed', 'Application submitted online by student.'),
  ('REQ1001', 2, 'Department HOD Verification', 'Pending', 'current', 'Awaiting verification by Department HOD.'),
  ('REQ1001', 3, 'Principal Approval', 'Pending', 'upcoming', 'Pending HOD clearance.'),
  ('REQ1001', 4, 'Document Ready', 'Pending', 'upcoming', 'Document dispatch/collection.'),

  ('REQ1002', 1, 'Request Submitted', DATE_FORMAT(DATE_SUB(NOW(), INTERVAL 5 DAY), '%d/%m/%Y, %h:%i:%s %p'), 'completed', 'Application submitted online by student.'),
  ('REQ1002', 2, 'Verified by Department HOD', DATE_FORMAT(DATE_SUB(NOW(), INTERVAL 4 DAY), '%d/%m/%Y, %h:%i:%s %p'), 'completed', 'Academic records verified. Forwarded to Principal.'),
  ('REQ1002', 3, 'Principal Approved', DATE_FORMAT(DATE_SUB(NOW(), INTERVAL 3 DAY), '%d/%m/%Y, %h:%i:%s %p'), 'completed', 'Approved for official certificate issue.'),
  ('REQ1002', 4, 'Document Ready', DATE_FORMAT(DATE_SUB(NOW(), INTERVAL 3 DAY), '%d/%m/%Y, %h:%i:%s %p'), 'completed', 'Document printed & ready for pickup.'),

  ('REQ1003', 1, 'Request Submitted', DATE_FORMAT(DATE_SUB(NOW(), INTERVAL 7 DAY), '%d/%m/%Y, %h:%i:%s %p'), 'completed', 'Application submitted online by student.'),
  ('REQ1003', 2, 'Rejected by Department HOD', DATE_FORMAT(DATE_SUB(NOW(), INTERVAL 6 DAY), '%d/%m/%Y, %h:%i:%s %p'), 'rejected', 'Department lab dues pending.');

-- --------------------------------------------------------------------------
-- Seed Data: Notifications
-- --------------------------------------------------------------------------
INSERT IGNORE INTO `notifications` (`notif_code`, `user_id`, `title`, `message`, `type`, `is_read`, `created_at`)
VALUES
  ('NOTIF1', '2021CSE045', 'Document Ready', 'Your Request REQ1002 (Consolidated Marksheet) has been approved by the Principal and is ready for pickup!', 'success', 0, DATE_SUB(NOW(), INTERVAL 3 DAY));
