<?php
// ==========================================================================
// RGCET Document E-Request Handling System - Notifications API
// ==========================================================================

require_once __DIR__ . '/../config/db.php';

try {
    $pdo = getDbConnection();
    $action = $_GET['action'] ?? 'list';
    $input = getJsonInput();

    switch ($action) {
        case 'list':
            $userId = trim($_GET['userId'] ?? '');
            if ($userId !== '') {
                $stmt = $pdo->prepare("SELECT * FROM notifications WHERE user_id = ? OR user_id = 'ALL' ORDER BY id DESC");
                $stmt->execute([$userId]);
            } else {
                $stmt = $pdo->query("SELECT * FROM notifications ORDER BY id DESC");
            }
            $rows = $stmt->fetchAll();
            $notifs = array_map(function ($r) {
                return [
                    'id' => $r['notif_code'],
                    'userId' => $r['user_id'],
                    'title' => $r['title'],
                    'message' => $r['message'],
                    'type' => $r['type'],
                    'read' => (bool)$r['is_read'],
                    'timestamp' => date('c', strtotime($r['created_at'])),
                ];
            }, $rows);
            jsonResponse(['success' => true, 'notifications' => $notifs]);
            break;

        case 'mark_read':
            $userId = trim($input['userId'] ?? '');
            if ($userId !== '') {
                $stmt = $pdo->prepare("UPDATE notifications SET is_read = 1 WHERE (user_id = ? OR user_id = 'ALL') AND is_read = 0");
                $stmt->execute([$userId]);
            }
            jsonResponse(['success' => true]);
            break;

        case 'unread_count':
            $userId = trim($_GET['userId'] ?? '');
            if ($userId === '') {
                jsonResponse(['success' => true, 'count' => 0]);
            }
            $stmt = $pdo->prepare("SELECT COUNT(*) FROM notifications WHERE (user_id = ? OR user_id = 'ALL') AND is_read = 0");
            $stmt->execute([$userId]);
            jsonResponse(['success' => true, 'count' => (int)$stmt->fetchColumn()]);
            break;

        default:
            jsonResponse(['success' => false, 'message' => 'Invalid notifications action.'], 400);
    }
} catch (Throwable $e) {
    jsonResponse(['success' => false, 'message' => 'Server error: ' . $e->getMessage()], 500);
}
