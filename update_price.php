<?php
require_once __DIR__ . '/db.php';
requireAdmin();

if ($_SERVER['REQUEST_METHOD'] !== 'POST') jsonResponse(['error' => 'POST only'], 405);
$in = json_decode(file_get_contents('php://input'), true) ?: [];
$id = (int)($in['item_id'] ?? 0);
$price = filter_var($in['price'] ?? null, FILTER_VALIDATE_FLOAT);

if ($id <= 0 || $price === false || $price <= 0 || $price > 100000) {
    jsonResponse(['error' => 'Valid item_id and price (> 0) required'], 400);
}

$pdo = db();
$exists = $pdo->prepare("SELECT 1 FROM items WHERE id = ?");
$exists->execute([$id]);
if (!$exists->fetch()) jsonResponse(['error' => 'Item not found'], 404);

$pdo->prepare("INSERT INTO prices (item_id, price, created_at) VALUES (?,?,?)")
    ->execute([$id, round($price, 2), time()]);
jsonResponse(['ok' => true]);
