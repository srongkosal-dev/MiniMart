<?php

namespace Database\Seeders;

use App\Models\Category;
use App\Models\Product;
use App\Models\StockMovement;
use App\Models\User;
use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\DB;
use RuntimeException;

class FruitsAndVegetablesProductsSeeder extends Seeder
{
    public function run(): void
    {
        $products = [
            [
                'product_name' => 'Fresh Apple',
                'barcode' => '2000000000009',
                'description' => 'Fresh red apples suitable for eating and cooking.',
                'cost_price' => 1.50,
                'selling_price' => 2.00,
                'stock_quantity' => 30,
                'minimum_stock' => 5,
                'unit' => 'Kg',
            ],
            [
                'product_name' => 'Fresh Banana',
                'barcode' => '2000000000010',
                'description' => 'Fresh ripe bananas, sold by weight.',
                'cost_price' => 0.80,
                'selling_price' => 1.20,
                'stock_quantity' => 50,
                'minimum_stock' => 10,
                'unit' => 'Kg',
            ],
            [
                'product_name' => 'Fresh Orange',
                'barcode' => '2000000000011',
                'description' => 'Fresh juicy oranges, suitable for eating and making juice.',
                'cost_price' => 1.20,
                'selling_price' => 1.70,
                'stock_quantity' => 25,
                'minimum_stock' => 5,
                'unit' => 'Kg',
            ],
            [
                'product_name' => 'Fresh Mango',
                'barcode' => '2000000000012',
                'description' => 'Fresh sweet mangoes, sold by weight.',
                'cost_price' => 1.00,
                'selling_price' => 1.50,
                'stock_quantity' => 40,
                'minimum_stock' => 8,
                'unit' => 'Kg',
            ],
            [
                'product_name' => 'Fresh Potato',
                'barcode' => '2000000000013',
                'description' => 'Fresh potatoes suitable for cooking and frying.',
                'cost_price' => 0.70,
                'selling_price' => 1.00,
                'stock_quantity' => 60,
                'minimum_stock' => 10,
                'unit' => 'Kg',
            ],
            [
                'product_name' => 'Fresh Tomato',
                'barcode' => '2000000000014',
                'description' => 'Fresh red tomatoes suitable for cooking and salads.',
                'cost_price' => 0.60,
                'selling_price' => 0.90,
                'stock_quantity' => 50,
                'minimum_stock' => 10,
                'unit' => 'Kg',
            ],
            [
                'product_name' => 'Fresh Cucumber',
                'barcode' => '2000000000015',
                'description' => 'Fresh green cucumbers suitable for salads and cooking.',
                'cost_price' => 0.50,
                'selling_price' => 0.80,
                'stock_quantity' => 40,
                'minimum_stock' => 8,
                'unit' => 'Kg',
            ],
            [
                'product_name' => 'Fresh Carrot',
                'barcode' => '2000000000016',
                'description' => 'Fresh carrots rich in color, suitable for cooking and salads.',
                'cost_price' => 0.80,
                'selling_price' => 1.20,
                'stock_quantity' => 35,
                'minimum_stock' => 8,
                'unit' => 'Kg',
            ],
        ];

        $result = DB::transaction(function () use ($products): array {
            $category = Category::query()
                ->whereRaw('LOWER(category_name) = ?', ['fruits & vegetables'])
                ->lockForUpdate()
                ->first();

            if (! $category) {
                throw new RuntimeException('The Fruits & Vegetables category does not exist. No products were inserted.');
            }

            $stockUserId = User::query()
                ->where('status', 'active')
                ->whereHas('role', fn ($query) => $query->whereIn('role_name', ['Admin', 'Administrator', 'Manager']))
                ->orderBy('user_id')
                ->value('user_id');

            $stockUserId ??= User::query()
                ->where('status', 'active')
                ->orderBy('user_id')
                ->value('user_id');

            $stockUserId ??= User::query()->orderBy('user_id')->value('user_id');

            if (! $stockUserId) {
                throw new RuntimeException('A user is required to record opening stock movements. No products were inserted.');
            }

            $inserted = 0;
            $skipped = 0;

            foreach ($products as $data) {
                $existingBarcode = Product::query()
                    ->where('barcode', $data['barcode'])
                    ->lockForUpdate()
                    ->first();

                if ($existingBarcode) {
                    if (
                        $existingBarcode->product_name !== $data['product_name']
                        || (int) $existingBarcode->category_id !== (int) $category->category_id
                    ) {
                        throw new RuntimeException("Barcode {$data['barcode']} is already assigned to a different product.");
                    }

                    $skipped++;
                    continue;
                }

                $existingName = Product::query()
                    ->where('category_id', $category->category_id)
                    ->where('product_name', $data['product_name'])
                    ->lockForUpdate()
                    ->first();

                if ($existingName) {
                    throw new RuntimeException("Product name '{$data['product_name']}' already exists with another barcode.");
                }

                $product = Product::create([
                    ...$data,
                    'category_id' => $category->category_id,
                    'status' => 'active',
                ]);

                StockMovement::create([
                    'product_id' => $product->product_id,
                    'user_id' => $stockUserId,
                    'movement_type' => 'adjustment_in',
                    'quantity' => (float) $data['stock_quantity'],
                    'reference_type' => 'product',
                    'reference_id' => $product->product_id,
                    'note' => 'Initial stock on product creation',
                    'movement_date' => now(),
                ]);

                $inserted++;
            }

            return [
                'category_id' => $category->category_id,
                'inserted' => $inserted,
                'skipped' => $skipped,
            ];
        });

        $this->command?->info(sprintf(
            'Fruits & Vegetables products complete: %d inserted, %d already present (category ID %d).',
            $result['inserted'],
            $result['skipped'],
            $result['category_id'],
        ));
    }
}
