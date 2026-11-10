<?php

namespace Database\Seeders;

use App\Models\Category;
use App\Models\Product;
use App\Models\StockMovement;
use App\Models\User;
use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\DB;
use RuntimeException;

class PersonalCareProductsSeeder extends Seeder
{
    public function run(): void
    {
        $products = [
            [
                'product_name' => 'Head & Shoulders Shampoo 400ml',
                'barcode' => '2000000000025',
                'description' => 'Anti-dandruff shampoo for cleaning hair and scalp, 400ml bottle.',
                'cost_price' => 2.50,
                'selling_price' => 3.20,
                'stock_quantity' => 30,
                'minimum_stock' => 5,
                'unit' => 'Bottle',
            ],
            [
                'product_name' => 'Pantene Shampoo 400ml',
                'barcode' => '2000000000026',
                'description' => 'Hair shampoo designed to clean and care for hair, 400ml bottle.',
                'cost_price' => 2.80,
                'selling_price' => 3.50,
                'stock_quantity' => 25,
                'minimum_stock' => 5,
                'unit' => 'Bottle',
            ],
            [
                'product_name' => 'Colgate Total Toothpaste 120g',
                'barcode' => '2000000000027',
                'description' => 'Toothpaste for daily oral hygiene and cleaning teeth, 120g tube.',
                'cost_price' => 1.20,
                'selling_price' => 1.60,
                'stock_quantity' => 40,
                'minimum_stock' => 8,
                'unit' => 'Tube',
            ],
            [
                'product_name' => 'Lifebuoy Soap 90g',
                'barcode' => '2000000000028',
                'description' => 'Bath soap for everyday hand and body cleansing, 90g bar.',
                'cost_price' => 0.50,
                'selling_price' => 0.75,
                'stock_quantity' => 80,
                'minimum_stock' => 15,
                'unit' => 'Bar',
            ],
            [
                'product_name' => 'Nivea Body Lotion 250ml',
                'barcode' => '2000000000029',
                'description' => 'Moisturizing body lotion for daily skin care, 250ml bottle.',
                'cost_price' => 2.50,
                'selling_price' => 3.20,
                'stock_quantity' => 25,
                'minimum_stock' => 5,
                'unit' => 'Bottle',
            ],
            [
                'product_name' => 'Rexona Deodorant 150ml',
                'barcode' => '2000000000030',
                'description' => 'Deodorant spray for personal freshness, 150ml can.',
                'cost_price' => 2.00,
                'selling_price' => 2.70,
                'stock_quantity' => 30,
                'minimum_stock' => 5,
                'unit' => 'Can',
            ],
            [
                'product_name' => 'Dove Beauty Bar 100g',
                'barcode' => '2000000000031',
                'description' => 'Moisturizing beauty cleansing bar for daily skin care, 100g.',
                'cost_price' => 0.80,
                'selling_price' => 1.10,
                'stock_quantity' => 60,
                'minimum_stock' => 10,
                'unit' => 'Bar',
            ],
            [
                'product_name' => 'Sunsilk Conditioner 320ml',
                'barcode' => '2000000000032',
                'description' => 'Hair conditioner designed to soften and smooth hair, 320ml bottle.',
                'cost_price' => 2.20,
                'selling_price' => 2.90,
                'stock_quantity' => 25,
                'minimum_stock' => 5,
                'unit' => 'Bottle',
            ],
        ];

        $result = DB::transaction(function () use ($products): array {
            $category = Category::query()
                ->whereRaw('LOWER(category_name) = ?', ['personal care'])
                ->lockForUpdate()
                ->first();

            if (! $category) {
                throw new RuntimeException('The Personal Care category does not exist. No products were inserted.');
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
            'Personal Care products complete: %d inserted, %d already present (category ID %d).',
            $result['inserted'],
            $result['skipped'],
            $result['category_id'],
        ));
    }
}
