<?php

declare(strict_types=1);

$autoloadPath = dirname(__DIR__) . '/vendor/autoload.php';
if (!is_file($autoloadPath)) {
    http_response_code(500);
    header('Content-Type: application/json; charset=utf-8');
    echo json_encode([
        'error' => 'Autoload Composer belum tersedia. Jalankan composer install.',
    ]);
    exit;
}

require $autoloadPath;

use App\Http\MenuController;
use App\Infrastructure\JsonMenuRepository;

$repository = new JsonMenuRepository(dirname(__DIR__) . '/menu.json');
$controller = new MenuController($repository);
$controller->handle();
