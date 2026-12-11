<?php
require_once __DIR__ . '/db.php';

$id = isset($_GET['item_id']) ? (int)$_GET['item_id'] : 0;
if ($id <= 0) jsonResponse(['error' => 'item_id required'], 400);

try {
    $pdo = db();
    $item = $pdo->prepare("SELECT id, name, unit FROM items WHERE id = ?");
    $item->execute([$id]);
    $row = $item->fetch();
    if (!$row) jsonResponse(['error' => 'Not found'], 404);

    $h = $pdo->prepare("SELECT price, created_at FROM prices WHERE item_id = ? ORDER BY id DESC LIMIT 100");
    $h->execute([$id]);
    $points = array_reverse($h->fetchAll());
    foreach ($points as &$p) { $p['price'] = (float)$p['price']; $p['created_at'] = (int)$p['created_at']; }

    jsonResponse(['item' => $row, 'points' => $points]);
} catch (Throwable $e) {
    jsonResponse(['error' => 'Server error'], 500);
}
