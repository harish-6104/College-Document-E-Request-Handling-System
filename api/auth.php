<?php
// ==========================================================================
// RGCET Document E-Request Handling System - Authentication & Profile API
// ==========================================================================

require_once __DIR__ . '/../config/db.php';

try {
    $pdo = getDbConnection();
    $action = $_GET['action'] ?? '';
    $input = getJsonInput();

    switch ($action) {
        case 'session':
            if (!empty($_SESSION['rgcet_session'])) {
                jsonResponse(['success' => true, 'session' => $_SESSION['rgcet_session']]);
            }
            jsonResponse(['success' => true, 'session' => null]);
            break;

        case 'register':
            $registerNo = strtoupper(trim($input['registerNo'] ?? ''));
            $fullName = trim($input['fullName'] ?? '');
            $email = strtolower(trim($input['email'] ?? ''));
            $mobile = trim($input['mobile'] ?? '');
            $department = trim($input['department'] ?? 'Computer Science & Engineering');
            $batch = trim($input['batch'] ?? '2020-2024');
            $password = $input['password'] ?? '';
            $confirmPassword = $input['confirmPassword'] ?? '';

            if (!$registerNo || !$fullName || !$email || !$mobile || !$password || !$confirmPassword) {
                jsonResponse(['success' => false, 'message' => 'All fields are required.']);
            }
            if (!filter_var($email, FILTER_VALIDATE_EMAIL)) {
                jsonResponse(['success' => false, 'message' => 'Please enter a valid email address.']);
            }
            if (strlen($password) < 8) {
                jsonResponse(['success' => false, 'message' => 'Password must be at least 8 characters long.']);
            }
            if ($password !== $confirmPassword) {
                jsonResponse(['success' => false, 'message' => 'Passwords do not match.']);
            }

            $chk = $pdo->prepare("SELECT id FROM users WHERE LOWER(register_no) = LOWER(?)");
            $chk->execute([$registerNo]);
            if ($chk->fetch()) {
                jsonResponse(['success' => false, 'message' => 'Register Number already exists.']);
            }

            $chkEmail = $pdo->prepare("SELECT id FROM users WHERE LOWER(email) = LOWER(?)");
            $chkEmail->execute([$email]);
            if ($chkEmail->fetch()) {
                jsonResponse(['success' => false, 'message' => 'Email address already exists.']);
            }

            $hash = password_hash($password, PASSWORD_DEFAULT);
            $stmt = $pdo->prepare("
                INSERT INTO users (register_no, full_name, role, email, mobile, department, batch, password_hash)
                VALUES (?, ?, 'student', ?, ?, ?, ?, ?)
            ");
            $stmt->execute([$registerNo, $fullName, $email, $mobile, $department, $batch, $hash]);

            $userRow = $pdo->prepare("SELECT * FROM users WHERE register_no = ?");
            $userRow->execute([$registerNo]);
            $user = formatUserRow($userRow->fetch());

            jsonResponse(['success' => true, 'message' => 'Registration successful!', 'user' => $user]);
            break;

        case 'login_student':
            $registerNo = trim($input['registerNo'] ?? '');
            $password = $input['password'] ?? '';

            if (!$registerNo || !$password) {
                jsonResponse(['success' => false, 'message' => 'Please enter Register Number and Password.']);
            }

            $stmt = $pdo->prepare("SELECT * FROM users WHERE LOWER(register_no) = LOWER(?) AND role = 'student' LIMIT 1");
            $stmt->execute([$registerNo]);
            $userRow = $stmt->fetch();

            if (!$userRow) {
                jsonResponse(['success' => false, 'message' => 'User not found with this Register Number.']);
            }

            if (!verifyPasswordAndUpgrade($pdo, $userRow, $password)) {
                jsonResponse(['success' => false, 'message' => 'Incorrect password. Please try again.']);
            }

            $sessionData = [
                'role' => 'student',
                'user' => formatUserRow($userRow),
                'loginTime' => date('c'),
            ];
            $_SESSION['rgcet_session'] = $sessionData;

            jsonResponse(['success' => true, 'message' => 'Login successful!', 'session' => $sessionData]);
            break;

        case 'login_admin':
            $username = strtolower(trim($input['username'] ?? ''));
            $password = $input['password'] ?? '';

            if (!$username || !$password) {
                jsonResponse(['success' => false, 'message' => 'Please enter Username and Password.']);
            }

            $stmt = $pdo->prepare("SELECT * FROM users WHERE LOWER(register_no) = LOWER(?) AND role IN ('hod_admin', 'principal_admin') LIMIT 1");
            $stmt->execute([$username]);
            $userRow = $stmt->fetch();

            if (!$userRow || !verifyPasswordAndUpgrade($pdo, $userRow, $password)) {
                jsonResponse(['success' => false, 'message' => 'Invalid HOD or Principal credentials.']);
            }

            $isPrincipal = ($userRow['role'] === 'principal_admin');
            $sessionData = [
                'role' => $userRow['role'],
                'user' => formatUserRow($userRow),
                'loginTime' => date('c'),
            ];
            $_SESSION['rgcet_session'] = $sessionData;

            jsonResponse([
                'success' => true,
                'message' => $isPrincipal ? 'Principal login successful!' : 'Department HOD login successful!',
                'session' => $sessionData,
                'redirect' => $isPrincipal ? 'principal-dashboard.html' : 'admin-dashboard.html',
            ]);
            break;

        case 'update_profile':
            if (empty($_SESSION['rgcet_session']) || $_SESSION['rgcet_session']['role'] !== 'student') {
                jsonResponse(['success' => false, 'message' => 'Unauthorized.'], 401);
            }

            $regNo = $_SESSION['rgcet_session']['user']['registerNo'];
            $email = strtolower(trim($input['email'] ?? ''));
            $mobile = trim($input['mobile'] ?? '');
            $newPassword = $input['password'] ?? '';

            if (!$email || !$mobile) {
                jsonResponse(['success' => false, 'message' => 'Email and Mobile Number are required.']);
            }

            if ($newPassword !== '') {
                if (strlen($newPassword) < 8) {
                    jsonResponse(['success' => false, 'message' => 'New Password must be at least 8 characters.']);
                }
                $hash = password_hash($newPassword, PASSWORD_DEFAULT);
                $stmt = $pdo->prepare("UPDATE users SET email = ?, mobile = ?, password_hash = ? WHERE register_no = ?");
                $stmt->execute([$email, $mobile, $hash, $regNo]);
            } else {
                $stmt = $pdo->prepare("UPDATE users SET email = ?, mobile = ? WHERE register_no = ?");
                $stmt->execute([$email, $mobile, $regNo]);
            }

            $fetch = $pdo->prepare("SELECT * FROM users WHERE register_no = ?");
            $fetch->execute([$regNo]);
            $updatedUser = formatUserRow($fetch->fetch());
            $_SESSION['rgcet_session']['user'] = $updatedUser;

            jsonResponse(['success' => true, 'message' => 'Profile updated successfully!', 'user' => $updatedUser, 'session' => $_SESSION['rgcet_session']]);
            break;

        case 'logout':
            $_SESSION = [];
            if (ini_get('session.use_cookies')) {
                $params = session_get_cookie_params();
                setcookie(session_name(), '', time() - 42000, $params['path'], $params['domain'], $params['secure'], $params['httponly']);
            }
            session_destroy();
            jsonResponse(['success' => true]);
            break;

        default:
            jsonResponse(['success' => false, 'message' => 'Invalid auth action.'], 400);
    }
} catch (Throwable $e) {
    jsonResponse(['success' => false, 'message' => 'Server error: ' . $e->getMessage()], 500);
}
