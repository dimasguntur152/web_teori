<?php

declare(strict_types=1);

namespace App\Contracts;

interface MenuRepositoryInterface
{
    /**
     * @return list<array<string, mixed>>
     */
    public function all(): array;
}
