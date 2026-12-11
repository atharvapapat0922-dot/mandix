<?php
require_once __DIR__ . '/config.php';

function db(): PDO {
    static $pdo = null;
    if ($pdo) return $pdo;
    $pdo = new PDO('sqlite:' . DB_PATH);
    $pdo->setAttribute(PDO::ATTR_ERRMODE, PDO::ERRMODE_EXCEPTION);
    $pdo->setAttribute(PDO::ATTR_DEFAULT_FETCH_MODE, PDO::FETCH_ASSOC);
    ensureSchema($pdo);
    return $pdo;
}

function ensureSchema(PDO $pdo): void {
    $pdo->exec("CREATE TABLE IF NOT EXISTS items (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        name TEXT NOT NULL UNIQUE,
        category TEXT NOT NULL,
        unit TEXT NOT NULL DEFAULT 'kg',
        base_price REAL NOT NULL
    )");
    $pdo->exec("CREATE TABLE IF NOT EXISTS prices (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        item_id INTEGER NOT NULL,
        price REAL NOT NULL,
        created_at INTEGER NOT NULL,
        FOREIGN KEY (item_id) REFERENCES items(id)
    )");
    $pdo->exec("CREATE INDEX IF NOT EXISTS idx_prices_item ON prices(item_id, id)");

    $count = (int)$pdo->query("SELECT COUNT(*) FROM items")->fetchColumn();
    if ($count === 0) seed($pdo);
}

function seed(PDO $pdo): void {
    $items = [
        // name, category, unit, price (INR)
        ['Tomato', 'Vegetables', 'kg', 30], ['Onion', 'Vegetables', 'kg', 28],
        ['Potato', 'Vegetables', 'kg', 25], ['Brinjal', 'Vegetables', 'kg', 40],
        ['Cauliflower', 'Vegetables', 'kg', 45], ['Cabbage', 'Vegetables', 'kg', 24],
        ['Okra (Bhendi)', 'Vegetables', 'kg', 50], ['Green Chilli', 'Vegetables', 'kg', 70],
        ['Carrot', 'Vegetables', 'kg', 48], ['Spinach (Palak)', 'Leafy', 'bunch', 12],
        ['Coriander', 'Leafy', 'bunch', 10], ['Fenugreek (Methi)', 'Leafy', 'bunch', 14],
        ['Banana', 'Fruits', 'dozen', 55], ['Apple', 'Fruits', 'kg', 150],
        ['Mango', 'Fruits', 'kg', 120], ['Pomegranate', 'Fruits', 'kg', 140],
        ['Rice (Basmati)', 'Grocery', 'kg', 95], ['Wheat Flour (Atta)', 'Grocery', 'kg', 42],
        ['Toor Dal', 'Grocery', 'kg', 150], ['Moong Dal', 'Grocery', 'kg', 120],
        ['Sugar', 'Grocery', 'kg', 44], ['Sunflower Oil', 'Grocery', 'litre', 135],
        ['Milk', 'Dairy', 'litre', 56], ['Eggs', 'Dairy', 'dozen', 78],
    ];
    $pdo->beginTransaction();
    $insItem  = $pdo->prepare("INSERT INTO items (name, category, unit, base_price) VALUES (?,?,?,?)");
    $insPrice = $pdo->prepare("INSERT INTO prices (item_id, price, created_at) VALUES (?,?,?)");
    $now = time();
    foreach ($items as $it) {
        $insItem->execute($it);
        $id = (int)$pdo->lastInsertId();
        // generate 30 points of back history so charts are not empty
        $p = (float)$it[3];
        $series = [];
        for ($i = 30; $i >= 1; $i--) {
            $p = clampPrice($p * (1 + (mt_rand(-200, 200) / 100) / 100), $it[3]);
            $series[] = [$p, $now - $i * TICK_SECONDS];
        }
        foreach ($series as $s) $insPrice->execute([$id, round($s[0], 2), $s[1]]);
        $insPrice->execute([$id, (float)$it[3], $now]);
    }
    $pdo->commit();
}

function clampPrice(float $price, float $base): float {
    return max($base * 0.5, min($base * 2.0, $price));
}

/** Simulates market movement if the last tick is old enough. */
function maybeTick(PDO $pdo): void {
    $last = (int)$pdo->query("SELECT COALESCE(MAX(created_at),0) FROM prices")->fetchColumn();
    if (time() - $last < TICK_SECONDS) return;

    $items = $pdo->query("SELECT i.id, i.base_price,
        (SELECT price FROM prices WHERE item_id = i.id ORDER BY id DESC LIMIT 1) AS price
        FROM items i")->fetchAll();
    $ins = $pdo->prepare("INSERT INTO prices (item_id, price, created_at) VALUES (?,?,?)");
    $del = $pdo->prepare("DELETE FROM prices WHERE item_id = ? AND id NOT IN
        (SELECT id FROM prices WHERE item_id = ? ORDER BY id DESC LIMIT " . (int)HISTORY_LIMIT . ")");
    $now = time();
    $pdo->beginTransaction();
    foreach ($items as $it) {
        $move = (mt_rand(-1000, 1000) / 1000) * (MAX_MOVE_PCT / 100);
        $new = clampPrice((float)$it['price'] * (1 + $move), (float)$it['base_price']);
        $ins->execute([$it['id'], round($new, 2), $now]);
        $del->execute([$it['id'], $it['id']]);
    }
    $pdo->commit();
}

function jsonResponse($data, int $code = 200): void {
    http_response_code($code);
    header('Content-Type: application/json; charset=utf-8');
    header('Cache-Control: no-store');
    echo json_encode($data);
    exit;
}

function startAdminSession(): void {
    if (session_status() === PHP_SESSION_NONE) {
        session_set_cookie_params(['httponly' => true, 'samesite' => 'Strict']);
        session_start();
    }
}

function requireAdmin(): void {
    startAdminSession();
    if (empty($_SESSION['admin'])) jsonResponse(['error' => 'Unauthorized'], 401);
}
