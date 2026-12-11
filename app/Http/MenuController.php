<?php

declare(strict_types=1);

namespace App\Http;

use App\Contracts\MenuRepositoryInterface;
use Throwable;

final class MenuController
{
    public function __construct(private readonly MenuRepositoryInterface $menus)
    {
    }

    public function handle(): void
    {
        header('Content-Type: application/json; charset=utf-8');
        header('Cache-Control: no-store');

        $method = $_SERVER['REQUEST_METHOD'] ?? 'GET';
        if ($method !== 'GET') {
            header('Allow: GET');
            $this->respond(405, ['error' => 'Metode permintaan tidak didukung.']);
            return;
        }

        try {
            $this->respond(200, $this->menus->all());
        } catch (Throwable $error) {
            error_log(sprintf(
                'Menu API gagal membaca data: %s: %s',
                $error::class,
                $error->getMessage(),
            ));
            $this->respond(500, ['error' => 'Data menu tidak dapat dimuat.']);
        }
    }

    private function respond(int $status, array $payload): void
    {
        http_response_code($status);
        echo json_encode(
            $payload,
            JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES | JSON_INVALID_UTF8_SUBSTITUTE,
        );
    }
}
