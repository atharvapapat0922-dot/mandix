<?php
require_once __DIR__ . '/db.php';
startAdminSession();
jsonResponse(['admin' => !empty($_SESSION['admin'])]);
