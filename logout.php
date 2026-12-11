<?php
require_once __DIR__ . '/db.php';
startAdminSession();
$_SESSION = [];
session_destroy();
jsonResponse(['ok' => true]);
