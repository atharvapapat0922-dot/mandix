<?php
require_once __DIR__ . '/db.php';

try {
    $pdo = db();
    maybeTick($pdo);

    $items = $pdo->query("SELECT id, name, category, unit, base_price FROM items ORDER BY name")->fetchAll();
    $stmt = $pdo->prepare("SELECT price FROM prices WHERE item_id = ? ORDER BY id DESC LIMIT 20");

    $out = [];
    foreach ($items as $it) {
        $stmt->execute([$it['id']]);
        $rows = array_reverse(array_column($stmt->fetchAll(), 'price'));
        $price = (float)end($rows);
        $prev  = count($rows) > 1 ? (float)$rows[count($rows) - 2] : $price;
        $change = $price - $prev;
        $out[] = [
            'id' => (int)$it['id'],
            'name' => $it['name'],
            'category' => $it['category'],
            'unit' => $it['unit'],
            'price' => round($price, 2),
            'change' => round($change, 2),
            'change_pct' => $prev > 0 ? round($change / $prev * 100, 2) : 0,
            'spark' => array_map('floatval', $rows),
        ];
    }
    jsonResponse(['updated' => time(), 'items' => $out]);
} catch (Throwable $e) {
    jsonResponse(['error' => 'Server error', 'detail' => $e->getMessage()], 500);
}
