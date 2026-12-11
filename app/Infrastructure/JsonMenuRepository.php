<?php

declare(strict_types=1);

namespace App\Infrastructure;

use App\Contracts\MenuRepositoryInterface;
use RuntimeException;
use UnexpectedValueException;

final class JsonMenuRepository implements MenuRepositoryInterface
{
    public function __construct(private readonly string $filePath)
    {
    }

    /**
     * @return list<array<string, mixed>>
     */
    public function all(): array
    {
        if (!is_file($this->filePath) || !is_readable($this->filePath)) {
            throw new RuntimeException('File data menu tidak tersedia atau tidak dapat dibaca.');
        }

        $contents = file_get_contents($this->filePath);
        if ($contents === false) {
            throw new RuntimeException('File data menu gagal dibaca.');
        }

        $menus = json_decode($contents, true, 512, JSON_THROW_ON_ERROR);
        if (!is_array($menus) || !array_is_list($menus)) {
            throw new UnexpectedValueException('Data menu harus berupa daftar JSON.');
        }

        return $menus;
    }
}
