<?php
require_once __DIR__ . '/db.php';

if ($_SERVER['REQUEST_METHOD'] !== 'POST') jsonResponse(['error' => 'POST only'], 405);
$in = json_decode(file_get_contents('php://input'), true) ?: [];
$user = (string)($in['username'] ?? '');
$pass = (string)($in['password'] ?? '');

if (hash_equals(ADMIN_USER, $user) && hash_equals(ADMIN_PASSWORD, $pass)) {
    startAdminSession();
    session_regenerate_id(true);
    $_SESSION['admin'] = true;
    jsonResponse(['ok' => true]);
}
jsonResponse(['error' => 'Invalid username or password'], 401);
