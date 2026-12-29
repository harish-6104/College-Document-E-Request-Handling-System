<?php
// ==========================================================================
// RGCET Document E-Request Handling System
// Database Configuration & Auto-Initializer (PHP + MySQL PDO)
// ==========================================================================

if (session_status() === PHP_SESSION_NONE) {
    session_start();
}

define('DB_HOST', '127.0.0.1');
define('DB_PORT', '3306');
define('DB_NAME', 'rgcet_erequest');
define('DB_USER', 'root');
define('DB_PASS', '');

function getDbConnection() {
    static $pdo = null;
    if ($pdo !== null) {
        return $pdo;
    }

    $options = [
        PDO::ATTR_ERRMODE => PDO::ERRMODE_EXCEPTION,
        PDO::ATTR_DEFAULT_FETCH_MODE => PDO::FETCH_ASSOC,
        PDO::ATTR_EMULATE_PREPARES => false,
    ];

    try {
        $dsn = 'mysql:host=' . DB_HOST . ';port=' . DB_PORT . ';dbname=' . DB_NAME . ';charset=utf8mb4';
        $pdo = new PDO($dsn, DB_USER, DB_PASS, $options);
    } catch (PDOException $e) {
        // If database does not exist yet, create it and initialize schema
        if ((int)$e->getCode() === 1049 || strpos($e->getMessage(), 'Unknown database') !== false) {
            $serverDsn = 'mysql:host=' . DB_HOST . ';port=' . DB_PORT . ';charset=utf8mb4';
            $serverPdo = new PDO($serverDsn, DB_USER, DB_PASS, $options);
            $serverPdo->exec("CREATE DATABASE IF NOT EXISTS `" . DB_NAME . "` CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci");
            $dsn = 'mysql:host=' . DB_HOST . ';port=' . DB_PORT . ';dbname=' . DB_NAME . ';charset=utf8mb4';
            $pdo = new PDO($dsn, DB_USER, DB_PASS, $options);
        } else {
            throw $e;
        }
    }

    ensureSchemaAndSeed($pdo);
    return $pdo;
}

function ensureSchemaAndSeed(PDO $pdo) {
    $pdo->exec("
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
        ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
    ");

    $pdo->exec("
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
        ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
    ");

    $pdo->exec("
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
        ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
    ");

    $pdo->exec("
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
        ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
    ");

    // Seed default users if empty
    $userCount = (int)$pdo->query("SELECT COUNT(*) FROM users")->fetchColumn();
    if ($userCount === 0) {
        $stmt = $pdo->prepare("
            INSERT INTO users (register_no, full_name, title, role, email, mobile, department, batch, password_hash, registered_at)
            VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
        ");
        $defaultUsers = [
            ['2021CSE045', 'Ramesh Kumar', null, 'student', 'ramesh.k@rgcet.edu.in', '9876543210', 'Computer Science & Engineering', '2020-2024', password_hash('password123', PASSWORD_DEFAULT), date('Y-m-d H:i:s', strtotime('-30 days'))],
            ['2021ECE012', 'Priya Dharshini', null, 'student', 'priya.ece@rgcet.edu.in', '9123456780', 'Electronics & Communication', '2020-2024', password_hash('password123', PASSWORD_DEFAULT), date('Y-m-d H:i:s', strtotime('-15 days'))],
            ['hod', 'Department HOD', 'Head of Department (HOD)', 'hod_admin', 'hod@rgcet.edu.in', '9000000001', 'Administration', 'Staff', password_hash('hod123', PASSWORD_DEFAULT), date('Y-m-d H:i:s')],
            ['admin', 'Department HOD', 'Head of Department (HOD)', 'hod_admin', 'admin@rgcet.edu.in', '9000000002', 'Administration', 'Staff', password_hash('admin123', PASSWORD_DEFAULT), date('Y-m-d H:i:s')],
            ['office', 'Department HOD', 'Head of Department (HOD)', 'hod_admin', 'office@rgcet.edu.in', '9000000003', 'Administration', 'Staff', password_hash('office123', PASSWORD_DEFAULT), date('Y-m-d H:i:s')],
            ['principal', 'Dr. Principal', 'College Principal & COE', 'principal_admin', 'principal@rgcet.edu.in', '9000000004', 'Executive Office', 'Staff', password_hash('principal123', PASSWORD_DEFAULT), date('Y-m-d H:i:s')],
        ];
        foreach ($defaultUsers as $u) {
            $stmt->execute($u);
        }
    }

    // Seed default requests if empty
    $reqCount = (int)$pdo->query("SELECT COUNT(*) FROM document_requests")->fetchColumn();
    if ($reqCount === 0) {
        $reqStmt = $pdo->prepare("
            INSERT INTO document_requests
              (request_code, reg_no, student_name, department, batch, year_of_passing, document_type, copies, reason, delivery_method, postal_address, current_status, hod_status, office_status, principal_status, hod_remarks, office_remarks, principal_remarks, rejection_reason, rejected_by, request_date)
            VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
        ");

        $reqStmt->execute([
            'REQ1001', '2021CSE045', 'Ramesh Kumar', 'Computer Science & Engineering', '2020-2024', '2024',
            'Provisional Certificate', 1, 'Required for Higher Education Admission (M.Tech)', 'Postal Service',
            'No. 12, Gandhi Street, Lawspet, Puducherry - 605008', 'Pending HOD Verification', 'Pending', 'Pending',
            'Pending', '', '', '', '', '', date('Y-m-d', strtotime('-2 days'))
        ]);

        $reqStmt->execute([
            'REQ1002', '2021CSE045', 'Ramesh Kumar', 'Computer Science & Engineering', '2020-2024', '2024',
            'Consolidated Marksheet', 2, 'Job Verification at TCS Innovation Lab', 'Collect in College', '',
            'Document Ready', 'Verified & Forwarded', 'Verified & Forwarded', 'Approved',
            'Academic records verified by CSE HOD. Clearance confirmed.', 'Academic records verified by CSE HOD.',
            'Approved for official certificate issue.', '', '', date('Y-m-d', strtotime('-5 days'))
        ]);

        $reqStmt->execute([
            'REQ1003', '2021ECE012', 'Priya Dharshini', 'Electronics & Communication', '2020-2024', '2024',
            'Marksheet', 1, 'Passport Verification', 'Collect in College', '',
            'Rejected by HOD', 'Rejected', 'Rejected', 'Pending',
            'Department lab dues pending.', 'Department lab dues pending.', '',
            'Department lab dues pending. Please contact ECE HOD office.', 'Department HOD', date('Y-m-d', strtotime('-7 days'))
        ]);

        $tlStmt = $pdo->prepare("
            INSERT INTO request_timeline (request_code, step_order, title, step_date, status, remarks)
            VALUES (?, ?, ?, ?, ?, ?)
        ");

        $timelines = [
            ['REQ1001', 1, 'Request Submitted', date('n/j/Y, g:i:s A', strtotime('-2 days')), 'completed', 'Application submitted online by student.'],
            ['REQ1001', 2, 'Department HOD Verification', 'Pending', 'current', 'Awaiting verification by Department HOD.'],
            ['REQ1001', 3, 'Principal Approval', 'Pending', 'upcoming', 'Pending HOD clearance.'],
            ['REQ1001', 4, 'Document Ready', 'Pending', 'upcoming', 'Document dispatch/collection.'],

            ['REQ1002', 1, 'Request Submitted', date('n/j/Y, g:i:s A', strtotime('-5 days')), 'completed', 'Application submitted online by student.'],
            ['REQ1002', 2, 'Verified by Department HOD', date('n/j/Y, g:i:s A', strtotime('-4 days')), 'completed', 'Academic records verified. Forwarded to Principal.'],
            ['REQ1002', 3, 'Principal Approved', date('n/j/Y, g:i:s A', strtotime('-3 days')), 'completed', 'Approved for official certificate issue.'],
            ['REQ1002', 4, 'Document Ready', date('n/j/Y, g:i:s A', strtotime('-3 days')), 'completed', 'Document printed & ready for pickup.'],

            ['REQ1003', 1, 'Request Submitted', date('n/j/Y, g:i:s A', strtotime('-7 days')), 'completed', 'Application submitted online by student.'],
            ['REQ1003', 2, 'Rejected by Department HOD', date('n/j/Y, g:i:s A', strtotime('-6 days')), 'rejected', 'Department lab dues pending.'],
        ];
        foreach ($timelines as $tl) {
            $tlStmt->execute($tl);
        }
    }

    // Seed default notifications if empty
    $notifCount = (int)$pdo->query("SELECT COUNT(*) FROM notifications")->fetchColumn();
    if ($notifCount === 0) {
        $nStmt = $pdo->prepare("
            INSERT INTO notifications (notif_code, user_id, title, message, type, is_read, created_at)
            VALUES (?, ?, ?, ?, ?, ?, ?)
        ");
        $nStmt->execute([
            'NOTIF1',
            '2021CSE045',
            'Document Ready',
            'Your Request REQ1002 (Consolidated Marksheet) has been approved by the Principal and is ready for pickup!',
            'success',
            0,
            date('Y-m-d H:i:s', strtotime('-3 days'))
        ]);
    }
}

function jsonResponse(array $payload, int $statusCode = 200) {
    http_response_code($statusCode);
    header('Content-Type: application/json; charset=utf-8');
    echo json_encode($payload);
    exit;
}

function getJsonInput() {
    $raw = file_get_contents('php://input');
    if (!$raw) {
        return [];
    }
    $decoded = json_decode($raw, true);
    return is_array($decoded) ? $decoded : [];
}

function formatUserRow(array $row) {
    if ($row['role'] === 'student') {
        return [
            'registerNo' => $row['register_no'],
            'fullName' => $row['full_name'],
            'email' => $row['email'],
            'mobile' => $row['mobile'],
            'department' => $row['department'],
            'batch' => $row['batch'],
            'registeredAt' => date('c', strtotime($row['registered_at'])),
        ];
    }

    return [
        'username' => $row['register_no'],
        'fullName' => $row['full_name'],
        'title' => $row['title'] ?: $row['full_name'],
        'email' => $row['email'],
        'mobile' => $row['mobile'],
        'department' => $row['department'],
    ];
}

function verifyPasswordAndUpgrade(PDO $pdo, array $userRow, string $plainPassword) {
    $stored = $userRow['password_hash'];
    if (password_verify($plainPassword, $stored)) {
        return true;
    }
    // Support freshly imported database.sql rows once, then upgrade to bcrypt
    if ($stored === $plainPassword) {
        $newHash = password_hash($plainPassword, PASSWORD_DEFAULT);
        $upd = $pdo->prepare("UPDATE users SET password_hash = ? WHERE id = ?");
        $upd->execute([$newHash, $userRow['id']]);
        return true;
    }
    return false;
}
