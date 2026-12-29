<?php
// ==========================================================================
// RGCET Document E-Request Handling System - Requests & Approval Workflow API
// ==========================================================================

require_once __DIR__ . '/../config/db.php';

function fetchRequestsWithTimeline(PDO $pdo, string $whereSql = '', array $params = []) {
    $sql = "SELECT * FROM document_requests" . ($whereSql ? " WHERE $whereSql" : "") . " ORDER BY id DESC";
    $stmt = $pdo->prepare($sql);
    $stmt->execute($params);
    $rows = $stmt->fetchAll();

    if (empty($rows)) {
        return [];
    }

    $codes = array_column($rows, 'request_code');
    $placeholders = implode(',', array_fill(0, count($codes), '?'));
    $tlStmt = $pdo->prepare("SELECT * FROM request_timeline WHERE request_code IN ($placeholders) ORDER BY request_code, step_order ASC");
    $tlStmt->execute($codes);
    $tlMap = [];
    foreach ($tlStmt->fetchAll() as $tl) {
        $tlMap[$tl['request_code']][] = [
            'title' => $tl['title'],
            'date' => $tl['step_date'],
            'status' => $tl['status'],
            'remarks' => $tl['remarks'] ?? '',
        ];
    }

    $result = [];
    foreach ($rows as $r) {
        $result[] = [
            'id' => $r['request_code'],
            'regNo' => $r['reg_no'],
            'studentName' => $r['student_name'],
            'department' => $r['department'],
            'batch' => $r['batch'],
            'yearOfPassing' => $r['year_of_passing'],
            'documentType' => $r['document_type'],
            'copies' => (int)$r['copies'],
            'reason' => $r['reason'],
            'deliveryMethod' => $r['delivery_method'],
            'postalAddress' => $r['postal_address'] ?? '',
            'currentStatus' => $r['current_status'],
            'status' => $r['current_status'],
            'hodStatus' => $r['hod_status'],
            'officeStatus' => $r['office_status'],
            'principalStatus' => $r['principal_status'],
            'hodRemarks' => $r['hod_remarks'] ?? '',
            'officeRemarks' => $r['office_remarks'] ?? '',
            'principalRemarks' => $r['principal_remarks'] ?? '',
            'rejectionReason' => $r['rejection_reason'] ?? '',
            'rejectedBy' => $r['rejected_by'] ?? '',
            'date' => $r['request_date'],
            'timeline' => $tlMap[$r['request_code']] ?? [],
        ];
    }
    return $result;
}

function createNotificationRecord(PDO $pdo, string $userId, string $title, string $message, string $type = 'info') {
    $notifCode = 'NOTIF_' . round(microtime(true) * 1000) . '_' . mt_rand(100, 999);
    $stmt = $pdo->prepare("
        INSERT INTO notifications (notif_code, user_id, title, message, type, is_read)
        VALUES (?, ?, ?, ?, ?, 0)
    ");
    $stmt->execute([$notifCode, $userId, $title, $message, $type]);
}

function replaceTimeline(PDO $pdo, string $reqCode, array $steps) {
    $del = $pdo->prepare("DELETE FROM request_timeline WHERE request_code = ?");
    $del->execute([$reqCode]);

    $ins = $pdo->prepare("
        INSERT INTO request_timeline (request_code, step_order, title, step_date, status, remarks)
        VALUES (?, ?, ?, ?, ?, ?)
    ");
    foreach ($steps as $idx => $step) {
        $ins->execute([$reqCode, $idx + 1, $step['title'], $step['date'], $step['status'], $step['remarks']]);
    }
}

try {
    $pdo = getDbConnection();
    $action = $_GET['action'] ?? 'list';
    $input = getJsonInput();

    switch ($action) {
        case 'list':
            $regNo = trim($_GET['regNo'] ?? '');
            if ($regNo !== '') {
                $data = fetchRequestsWithTimeline($pdo, 'LOWER(reg_no) = LOWER(?)', [$regNo]);
            } else {
                $data = fetchRequestsWithTimeline($pdo);
            }
            jsonResponse(['success' => true, 'requests' => $data]);
            break;

        case 'get':
            $reqId = trim($_GET['id'] ?? '');
            $data = fetchRequestsWithTimeline($pdo, 'request_code = ?', [$reqId]);
            jsonResponse(['success' => true, 'request' => $data[0] ?? null]);
            break;

        case 'create':
            $regNo = trim($input['regNo'] ?? '');
            $studentName = trim($input['studentName'] ?? '');
            $department = trim($input['department'] ?? 'Engineering');
            $batch = trim($input['batch'] ?? '2020-2024');
            $yearOfPassing = trim($input['yearOfPassing'] ?? '');
            $documentType = trim($input['documentType'] ?? '');
            $copies = max(1, (int)($input['copies'] ?? 1));
            $reason = trim($input['reason'] ?? '');
            $deliveryMethod = trim($input['deliveryMethod'] ?? 'Collect in College');
            $postalAddress = trim($input['postalAddress'] ?? '');

            if (!$regNo || !$studentName || !$yearOfPassing || !$documentType || !$reason) {
                jsonResponse(['success' => false, 'message' => 'Missing required request fields.'], 400);
            }

            $pdo->beginTransaction();

            $codes = $pdo->query("SELECT request_code FROM document_requests")->fetchAll(PDO::FETCH_COLUMN);
            $maxNum = 1000;
            foreach ($codes as $code) {
                if (preg_match('/(\d+)/', $code, $m)) {
                    $maxNum = max($maxNum, (int)$m[1]);
                }
            }
            $newCode = 'REQ' . ($maxNum + 1);
            $today = date('Y-m-d');
            $nowStr = date('n/j/Y, g:i:s A');

            $stmt = $pdo->prepare("
                INSERT INTO document_requests
                  (request_code, reg_no, student_name, department, batch, year_of_passing, document_type, copies, reason, delivery_method, postal_address, current_status, hod_status, office_status, principal_status, hod_remarks, office_remarks, principal_remarks, rejection_reason, rejected_by, request_date)
                VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'Pending HOD Verification', 'Pending', 'Pending', 'Pending', '', '', '', '', '', ?)
            ");
            $stmt->execute([
                $newCode, $regNo, $studentName, $department, $batch, $yearOfPassing,
                $documentType, $copies, $reason, $deliveryMethod, $postalAddress, $today
            ]);

            replaceTimeline($pdo, $newCode, [
                ['title' => 'Request Submitted', 'date' => $nowStr, 'status' => 'completed', 'remarks' => 'Application submitted online by student.'],
                ['title' => 'Department HOD Verification', 'date' => 'Pending', 'status' => 'current', 'remarks' => 'Awaiting verification by Department HOD.'],
                ['title' => 'Principal Approval', 'date' => 'Pending', 'status' => 'upcoming', 'remarks' => 'Pending HOD clearance.'],
                ['title' => 'Document Ready', 'date' => 'Pending', 'status' => 'upcoming', 'remarks' => 'Document dispatch/collection.'],
            ]);

            createNotificationRecord(
                $pdo,
                $regNo,
                'Request Submitted',
                "Your document request {$newCode} ({$documentType}) has been submitted successfully and is pending Department HOD verification.",
                'info'
            );

            $pdo->commit();

            $created = fetchRequestsWithTimeline($pdo, 'request_code = ?', [$newCode]);
            jsonResponse(['success' => true, 'request' => $created[0]]);
            break;

        case 'hod_forward':
            $reqId = trim($input['id'] ?? '');
            $remarks = trim($input['remarks'] ?? '');
            $finalRemarks = $remarks !== '' ? $remarks : 'Academic & department records verified by HOD.';

            $existing = fetchRequestsWithTimeline($pdo, 'request_code = ?', [$reqId]);
            if (empty($existing)) {
                jsonResponse(['success' => false, 'message' => 'Request not found.'], 404);
            }
            $req = $existing[0];
            $nowStr = date('n/j/Y, g:i:s A');
            $firstDate = $req['timeline'][0]['date'] ?? $nowStr;

            $pdo->beginTransaction();
            $stmt = $pdo->prepare("
                UPDATE document_requests
                SET current_status = 'Forwarded to Principal',
                    hod_status = 'Verified & Forwarded',
                    office_status = 'Verified & Forwarded',
                    hod_remarks = ?,
                    office_remarks = ?
                WHERE request_code = ?
            ");
            $stmt->execute([$finalRemarks, $finalRemarks, $reqId]);

            replaceTimeline($pdo, $reqId, [
                ['title' => 'Request Submitted', 'date' => $firstDate, 'status' => 'completed', 'remarks' => 'Application submitted online by student.'],
                ['title' => 'Verified by Department HOD', 'date' => $nowStr, 'status' => 'completed', 'remarks' => $remarks !== '' ? $remarks : 'Academic records & clearance verified by Department HOD.'],
                ['title' => 'Principal Approval', 'date' => 'Pending', 'status' => 'current', 'remarks' => 'Awaiting review and approval by Principal.'],
                ['title' => 'Document Ready', 'date' => 'Pending', 'status' => 'upcoming', 'remarks' => 'Final document clearance & printing.'],
            ]);

            createNotificationRecord(
                $pdo,
                $req['regNo'],
                'Verified by Department HOD',
                "Your request {$reqId} has been verified by the Department HOD and forwarded to the Principal for final approval.",
                'info'
            );
            $pdo->commit();

            $updated = fetchRequestsWithTimeline($pdo, 'request_code = ?', [$reqId]);
            jsonResponse(['success' => true, 'request' => $updated[0]]);
            break;

        case 'hod_reject':
            $reqId = trim($input['id'] ?? '');
            $rejectionReason = trim($input['rejectionReason'] ?? '');
            $remarks = trim($input['remarks'] ?? '');
            if ($rejectionReason === '') {
                jsonResponse(['success' => false, 'message' => 'Rejection reason is required.'], 400);
            }

            $existing = fetchRequestsWithTimeline($pdo, 'request_code = ?', [$reqId]);
            if (empty($existing)) {
                jsonResponse(['success' => false, 'message' => 'Request not found.'], 404);
            }
            $req = $existing[0];
            $nowStr = date('n/j/Y, g:i:s A');
            $firstDate = $req['timeline'][0]['date'] ?? $nowStr;
            $finalRemarks = $remarks !== '' ? $remarks : $rejectionReason;

            $pdo->beginTransaction();
            $stmt = $pdo->prepare("
                UPDATE document_requests
                SET current_status = 'Rejected by HOD',
                    hod_status = 'Rejected',
                    office_status = 'Rejected',
                    rejected_by = 'Department HOD',
                    rejection_reason = ?,
                    hod_remarks = ?,
                    office_remarks = ?
                WHERE request_code = ?
            ");
            $stmt->execute([$rejectionReason, $finalRemarks, $finalRemarks, $reqId]);

            replaceTimeline($pdo, $reqId, [
                ['title' => 'Request Submitted', 'date' => $firstDate, 'status' => 'completed', 'remarks' => 'Application submitted online by student.'],
                ['title' => 'Rejected by Department HOD', 'date' => $nowStr, 'status' => 'rejected', 'remarks' => "Reason: {$rejectionReason}"],
            ]);

            createNotificationRecord(
                $pdo,
                $req['regNo'],
                'Rejected by Department HOD',
                "Your request {$reqId} was rejected during Department HOD verification. Reason: {$rejectionReason}",
                'error'
            );
            $pdo->commit();

            $updated = fetchRequestsWithTimeline($pdo, 'request_code = ?', [$reqId]);
            jsonResponse(['success' => true, 'request' => $updated[0]]);
            break;

        case 'principal_approve':
            $reqId = trim($input['id'] ?? '');
            $remarks = trim($input['remarks'] ?? '');
            $finalRemarks = $remarks !== '' ? $remarks : 'Approved for official document generation.';

            $existing = fetchRequestsWithTimeline($pdo, 'request_code = ?', [$reqId]);
            if (empty($existing)) {
                jsonResponse(['success' => false, 'message' => 'Request not found.'], 404);
            }
            $req = $existing[0];
            $nowStr = date('n/j/Y, g:i:s A');
            $firstDate = $req['timeline'][0]['date'] ?? $nowStr;
            $secondDate = $req['timeline'][1]['date'] ?? $nowStr;

            $pdo->beginTransaction();
            $stmt = $pdo->prepare("
                UPDATE document_requests
                SET current_status = 'Approved',
                    principal_status = 'Approved',
                    principal_remarks = ?
                WHERE request_code = ?
            ");
            $stmt->execute([$finalRemarks, $reqId]);

            replaceTimeline($pdo, $reqId, [
                ['title' => 'Request Submitted', 'date' => $firstDate, 'status' => 'completed', 'remarks' => 'Application submitted online by student.'],
                ['title' => 'Verified by Department HOD', 'date' => $secondDate, 'status' => 'completed', 'remarks' => $req['hodRemarks'] ?: ($req['officeRemarks'] ?: 'Verified by Department HOD.')],
                ['title' => 'Approved by Principal', 'date' => $nowStr, 'status' => 'completed', 'remarks' => $remarks !== '' ? $remarks : 'Approved by Principal.'],
                ['title' => 'Document Ready', 'date' => $nowStr, 'status' => 'completed', 'remarks' => 'Document generated and ready for collection/courier.'],
            ]);

            createNotificationRecord(
                $pdo,
                $req['regNo'],
                'Approved by Principal',
                "Great news! Your request {$reqId} ({$req['documentType']}) has been approved by the Principal and is Document Ready!",
                'success'
            );
            $pdo->commit();

            $updated = fetchRequestsWithTimeline($pdo, 'request_code = ?', [$reqId]);
            jsonResponse(['success' => true, 'request' => $updated[0]]);
            break;

        case 'principal_reject':
            $reqId = trim($input['id'] ?? '');
            $rejectionReason = trim($input['rejectionReason'] ?? '');
            $remarks = trim($input['remarks'] ?? '');
            if ($rejectionReason === '') {
                jsonResponse(['success' => false, 'message' => 'Rejection reason is required.'], 400);
            }

            $existing = fetchRequestsWithTimeline($pdo, 'request_code = ?', [$reqId]);
            if (empty($existing)) {
                jsonResponse(['success' => false, 'message' => 'Request not found.'], 404);
            }
            $req = $existing[0];
            $nowStr = date('n/j/Y, g:i:s A');
            $firstDate = $req['timeline'][0]['date'] ?? $nowStr;
            $secondDate = $req['timeline'][1]['date'] ?? $nowStr;
            $finalRemarks = $remarks !== '' ? $remarks : $rejectionReason;

            $pdo->beginTransaction();
            $stmt = $pdo->prepare("
                UPDATE document_requests
                SET current_status = 'Rejected by Principal',
                    principal_status = 'Rejected',
                    rejected_by = 'Principal',
                    rejection_reason = ?,
                    principal_remarks = ?
                WHERE request_code = ?
            ");
            $stmt->execute([$rejectionReason, $finalRemarks, $reqId]);

            replaceTimeline($pdo, $reqId, [
                ['title' => 'Request Submitted', 'date' => $firstDate, 'status' => 'completed', 'remarks' => 'Application submitted online by student.'],
                ['title' => 'Verified by Department HOD', 'date' => $secondDate, 'status' => 'completed', 'remarks' => $req['hodRemarks'] ?: ($req['officeRemarks'] ?: 'Verified by Department HOD.')],
                ['title' => 'Rejected by Principal', 'date' => $nowStr, 'status' => 'rejected', 'remarks' => "Reason: {$rejectionReason}"],
            ]);

            createNotificationRecord(
                $pdo,
                $req['regNo'],
                'Rejected by Principal',
                "Your request {$reqId} was reviewed and rejected by the Principal. Reason: {$rejectionReason}",
                'error'
            );
            $pdo->commit();

            $updated = fetchRequestsWithTimeline($pdo, 'request_code = ?', [$reqId]);
            jsonResponse(['success' => true, 'request' => $updated[0]]);
            break;

        default:
            jsonResponse(['success' => false, 'message' => 'Invalid requests action.'], 400);
    }
} catch (Throwable $e) {
    if (isset($pdo) && $pdo->inTransaction()) {
        $pdo->rollBack();
    }
    jsonResponse(['success' => false, 'message' => 'Server error: ' . $e->getMessage()], 500);
}
