<?php

namespace Database\Seeders;

use Illuminate\Database\Seeder;
use App\Models\Category;
use App\Models\Menu;

class MenuSeeder extends Seeder
{
    public function run(): void
    {
        $jsonPath = dirname(base_path()) . '/menu.json';

        if (!file_exists($jsonPath)) {
            throw new \RuntimeException('File menu.json tidak ditemukan.');
        }

        $menus = json_decode(file_get_contents($jsonPath), true);

        if (!is_array($menus)) {
            throw new \RuntimeException('Format menu.json tidak valid.');
        }

        foreach ($menus as $item) {

            $category = Category::firstOrCreate([
                'name' => $item['category'],
            ]);

            Menu::updateOrCreate(
                ['id' => $item['id']],
                [
                    'category_id' => $category->id,
                    'name' => $item['name'],
                    'description' => $item['description'],
                    'price' => $item['price'],
                    'image' => $item['image'],
                    'label' => $item['label'],
                    'status' => $item['status'],
                ]
            );
        }
    }
}
