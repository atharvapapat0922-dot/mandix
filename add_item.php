<?php
require_once __DIR__ . '/db.php';
requireAdmin();

if ($_SERVER['REQUEST_METHOD'] !== 'POST') jsonResponse(['error' => 'POST only'], 405);
$in = json_decode(file_get_contents('php://input'), true) ?: [];
$name = trim((string)($in['name'] ?? ''));
$cat  = trim((string)($in['category'] ?? ''));
$unit = trim((string)($in['unit'] ?? 'kg'));
$price = filter_var($in['price'] ?? null, FILTER_VALIDATE_FLOAT);

if ($name === '' || strlen($name) > 60 || $cat === '' || strlen($cat) > 30 || $price === false || $price <= 0) {
    jsonResponse(['error' => 'name, category and price are required'], 400);
}
try {
    $pdo = db();
    $pdo->prepare("INSERT INTO items (name, category, unit, base_price) VALUES (?,?,?,?)")
        ->execute([$name, $cat, $unit ?: 'kg', $price]);
    $id = (int)$pdo->lastInsertId();
    $pdo->prepare("INSERT INTO prices (item_id, price, created_at) VALUES (?,?,?)")
        ->execute([$id, round($price, 2), time()]);
    jsonResponse(['ok' => true, 'id' => $id]);
} catch (PDOException $e) {
    jsonResponse(['error' => 'Item already exists'], 409);
}
