<?php

namespace Database\Seeders;

use App\Models\Category;
use App\Models\Product;
use App\Models\StockMovement;
use App\Models\User;
use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\DB;
use RuntimeException;

class HouseholdProductsSeeder extends Seeder
{
    public function run(): void
    {
        $products = [
            [
                'product_name' => 'Sunlight Dishwashing Liquid 500ml',
                'barcode' => '2000000000017',
                'description' => 'Dishwashing liquid for cleaning dishes and kitchen utensils, 500ml bottle.',
                'cost_price' => 1.20,
                'selling_price' => 1.60,
                'stock_quantity' => 40,
                'minimum_stock' => 8,
                'unit' => 'Bottle',
            ],
            [
                'product_name' => 'OMO Laundry Detergent 1kg',
                'barcode' => '2000000000018',
                'description' => 'Laundry detergent powder for washing clothes, 1kg pack.',
                'cost_price' => 2.00,
                'selling_price' => 2.50,
                'stock_quantity' => 30,
                'minimum_stock' => 5,
                'unit' => 'Pack',
            ],
            [
                'product_name' => 'Mama Lemon Dishwashing Liquid 500ml',
                'barcode' => '2000000000019',
                'description' => 'Lemon-scented dishwashing liquid for removing grease and cleaning dishes.',
                'cost_price' => 1.00,
                'selling_price' => 1.40,
                'stock_quantity' => 35,
                'minimum_stock' => 7,
                'unit' => 'Bottle',
            ],
            [
                'product_name' => 'Downy Fabric Softener 1L',
                'barcode' => '2000000000020',
                'description' => 'Fabric softener for keeping clothes soft and fresh, 1L bottle.',
                'cost_price' => 2.50,
                'selling_price' => 3.20,
                'stock_quantity' => 25,
                'minimum_stock' => 5,
                'unit' => 'Bottle',
            ],
            [
                'product_name' => 'Clorox Bleach 1L',
                'barcode' => '2000000000021',
                'description' => 'Household bleach for cleaning and disinfecting suitable surfaces, 1L bottle.',
                'cost_price' => 1.50,
                'selling_price' => 2.00,
                'stock_quantity' => 25,
                'minimum_stock' => 5,
                'unit' => 'Bottle',
            ],
            [
                'product_name' => 'Vinda Toilet Tissue 10 Rolls',
                'barcode' => '2000000000022',
                'description' => 'Soft toilet tissue paper containing 10 rolls per pack.',
                'cost_price' => 2.00,
                'selling_price' => 2.70,
                'stock_quantity' => 40,
                'minimum_stock' => 8,
                'unit' => 'Pack',
            ],
            [
                'product_name' => 'Scott Kitchen Paper Towels 2 Rolls',
                'barcode' => '2000000000023',
                'description' => 'Absorbent kitchen paper towels for cleaning and wiping surfaces, 2-roll pack.',
                'cost_price' => 1.80,
                'selling_price' => 2.40,
                'stock_quantity' => 30,
                'minimum_stock' => 5,
                'unit' => 'Pack',
            ],
            [
                'product_name' => 'Glad Garbage Bags 30 Pieces',
                'barcode' => '2000000000024',
                'description' => 'Durable household garbage bags, 30 pieces per pack.',
                'cost_price' => 1.20,
                'selling_price' => 1.70,
                'stock_quantity' => 35,
                'minimum_stock' => 7,
                'unit' => 'Pack',
            ],
        ];

        $result = DB::transaction(function () use ($products): array {
            $category = Category::query()
                ->whereRaw('LOWER(category_name) = ?', ['household products'])
                ->lockForUpdate()
                ->first();

            if (! $category) {
                throw new RuntimeException('The Household Products category does not exist. No products were inserted.');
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
            'Household products complete: %d inserted, %d already present (category ID %d).',
            $result['inserted'],
            $result['skipped'],
            $result['category_id'],
        ));
    }
}
