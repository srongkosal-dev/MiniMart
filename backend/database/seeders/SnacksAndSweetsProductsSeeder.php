<?php

namespace Database\Seeders;

use App\Models\Category;
use App\Models\Product;
use App\Models\StockMovement;
use App\Models\User;
use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\DB;
use RuntimeException;

class SnacksAndSweetsProductsSeeder extends Seeder
{
    public function run(): void
    {
        $products = [
            [
                'product_name' => 'Lay\'s Classic Potato Chips 50g',
                'barcode' => '2000000000033',
                'description' => 'Crispy salted potato chips in a 50g pack.',
                'cost_price' => 0.65,
                'selling_price' => 0.90,
                'stock_quantity' => 50,
                'minimum_stock' => 10,
                'unit' => 'Pack',
            ],
            [
                'product_name' => 'Pringles Original 100g',
                'barcode' => '2000000000034',
                'description' => 'Original-flavored crispy potato chips in a 100g can.',
                'cost_price' => 1.50,
                'selling_price' => 2.00,
                'stock_quantity' => 30,
                'minimum_stock' => 5,
                'unit' => 'Can',
            ],
            [
                'product_name' => 'Oreo Original Cookies 133g',
                'barcode' => '2000000000035',
                'description' => 'Chocolate sandwich cookies with vanilla-flavored cream filling, 133g pack.',
                'cost_price' => 0.80,
                'selling_price' => 1.10,
                'stock_quantity' => 45,
                'minimum_stock' => 8,
                'unit' => 'Pack',
            ],
            [
                'product_name' => 'Pocky Chocolate 45g',
                'barcode' => '2000000000036',
                'description' => 'Crunchy biscuit sticks coated with chocolate, 45g pack.',
                'cost_price' => 0.70,
                'selling_price' => 1.00,
                'stock_quantity' => 40,
                'minimum_stock' => 8,
                'unit' => 'Pack',
            ],
            [
                'product_name' => 'KitKat Chocolate Bar 41.5g',
                'barcode' => '2000000000037',
                'description' => 'Chocolate-covered wafer bar, 41.5g.',
                'cost_price' => 0.55,
                'selling_price' => 0.80,
                'stock_quantity' => 50,
                'minimum_stock' => 10,
                'unit' => 'Bar',
            ],
            [
                'product_name' => 'Snickers Chocolate Bar 50g',
                'barcode' => '2000000000038',
                'description' => 'Chocolate bar with caramel, peanuts and nougat, 50g.',
                'cost_price' => 0.65,
                'selling_price' => 0.90,
                'stock_quantity' => 40,
                'minimum_stock' => 8,
                'unit' => 'Bar',
            ],
            [
                'product_name' => 'M&M\'s Milk Chocolate 45g',
                'barcode' => '2000000000039',
                'description' => 'Colorful milk chocolate candies in a 45g pack.',
                'cost_price' => 0.70,
                'selling_price' => 1.00,
                'stock_quantity' => 35,
                'minimum_stock' => 7,
                'unit' => 'Pack',
            ],
            [
                'product_name' => 'Mentos Mint Candy 37.5g',
                'barcode' => '2000000000040',
                'description' => 'Mint-flavored chewy candy rolls, 37.5g pack.',
                'cost_price' => 0.35,
                'selling_price' => 0.50,
                'stock_quantity' => 60,
                'minimum_stock' => 10,
                'unit' => 'Roll',
            ],
        ];

        $result = DB::transaction(function () use ($products): array {
            $category = Category::query()
                ->whereRaw('LOWER(category_name) = ?', ['snacks & sweets'])
                ->lockForUpdate()
                ->first();

            if (! $category) {
                throw new RuntimeException('The Snacks & Sweets category does not exist. No products were inserted.');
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
            'Snacks & Sweets products complete: %d inserted, %d already present (category ID %d).',
            $result['inserted'],
            $result['skipped'],
            $result['category_id'],
        ));
    }
}
