<?php

namespace Database\Seeders;

use App\Models\Category;
use App\Models\Product;
use App\Models\StockMovement;
use App\Models\User;
use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\DB;
use RuntimeException;

class BeverageProductsSeeder extends Seeder
{
    public function run(): void
    {
        $products = [
            [
                'product_name' => 'Coca-Cola Original 330ml',
                'barcode' => '2000000000001',
                'description' => 'Carbonated cola soft drink, 330ml can.',
                'cost_price' => 0.40,
                'selling_price' => 0.60,
                'stock_quantity' => 100,
                'minimum_stock' => 20,
                'unit' => 'Can',
            ],
            [
                'product_name' => 'Pepsi Original 330ml',
                'barcode' => '2000000000002',
                'description' => 'Carbonated cola-flavored soft drink, 330ml can.',
                'cost_price' => 0.40,
                'selling_price' => 0.60,
                'stock_quantity' => 80,
                'minimum_stock' => 20,
                'unit' => 'Can',
            ],
            [
                'product_name' => 'Sting Energy Drink 330ml',
                'barcode' => '2000000000003',
                'description' => 'Carbonated energy drink in a 330ml can.',
                'cost_price' => 0.35,
                'selling_price' => 0.50,
                'stock_quantity' => 60,
                'minimum_stock' => 15,
                'unit' => 'Can',
            ],
            [
                'product_name' => 'Red Bull Energy Drink 250ml',
                'barcode' => '2000000000004',
                'description' => 'Energy drink packaged in a 250ml can.',
                'cost_price' => 0.70,
                'selling_price' => 1.00,
                'stock_quantity' => 50,
                'minimum_stock' => 10,
                'unit' => 'Can',
            ],
            [
                'product_name' => 'Drinking Water 500ml',
                'barcode' => '2000000000005',
                'description' => 'Purified packaged drinking water in a 500ml bottle.',
                'cost_price' => 0.10,
                'selling_price' => 0.25,
                'stock_quantity' => 200,
                'minimum_stock' => 30,
                'unit' => 'Bottle',
            ],
            [
                'product_name' => 'Fanta Orange 330ml',
                'barcode' => '2000000000006',
                'description' => 'Orange-flavored carbonated soft drink, 330ml can.',
                'cost_price' => 0.40,
                'selling_price' => 0.60,
                'stock_quantity' => 70,
                'minimum_stock' => 15,
                'unit' => 'Can',
            ],
            [
                'product_name' => 'Minute Maid Orange Juice 250ml',
                'barcode' => '2000000000007',
                'description' => 'Orange-flavored juice drink in a 250ml carton.',
                'cost_price' => 0.50,
                'selling_price' => 0.75,
                'stock_quantity' => 50,
                'minimum_stock' => 10,
                'unit' => 'Pack',
            ],
            [
                'product_name' => 'Oishi Green Tea 500ml',
                'barcode' => '2000000000008',
                'description' => 'Ready-to-drink green tea beverage, 500ml bottle.',
                'cost_price' => 0.45,
                'selling_price' => 0.75,
                'stock_quantity' => 60,
                'minimum_stock' => 15,
                'unit' => 'Bottle',
            ],
        ];

        $result = DB::transaction(function () use ($products): array {
            $category = Category::query()
                ->whereRaw('LOWER(category_name) = ?', ['beverages'])
                ->lockForUpdate()
                ->first();

            if (! $category) {
                throw new RuntimeException('The Beverages category does not exist. No products were inserted.');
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

                $openingStock = (float) $data['stock_quantity'];
                $product = Product::create([
                    ...$data,
                    'category_id' => $category->category_id,
                    'status' => 'active',
                ]);

                StockMovement::create([
                    'product_id' => $product->product_id,
                    'user_id' => $stockUserId,
                    'movement_type' => 'adjustment_in',
                    'quantity' => $openingStock,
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
            'Beverage products complete: %d inserted, %d already present (category ID %d).',
            $result['inserted'],
            $result['skipped'],
            $result['category_id'],
        ));
    }
}
