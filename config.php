<?php
// ---- Configuration ----
// CHANGE THE ADMIN PASSWORD before deploying anywhere public.
define('ADMIN_USER', 'admin');
define('ADMIN_PASSWORD', 'admin123');

define('DB_PATH', __DIR__ . '/../data/market.db');
define('TICK_SECONDS', 15);      // how often simulated prices move
define('MAX_MOVE_PCT', 3.0);     // max % move per tick
define('HISTORY_LIMIT', 300);    // price points kept per item
