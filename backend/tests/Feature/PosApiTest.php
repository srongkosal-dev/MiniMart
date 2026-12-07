<?php

namespace Tests\Feature;

use App\Models\Category;
use App\Models\Product;
use App\Models\Role;
use App\Models\Supplier;
use App\Models\User;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Carbon;
use Illuminate\Support\Facades\Http;
use Illuminate\Support\Facades\Schema;
use Tests\TestCase;

class PosApiTest extends TestCase
{
    protected function setUp(): void
    {
        parent::setUp();
        config(['session.driver' => 'array', 'cache.default' => 'array']);
        $this->createSchema();
    }

    public function test_login_uses_username_and_returns_the_role_without_password(): void
    {
        $user = $this->user('Cashier');

        $this->postJson('/api/login', ['username' => $user->username, 'password' => 'demo-password'])
            ->assertOk()
            ->assertJsonPath('user.username', $user->username)
            ->assertJsonPath('user.role', 'Cashier')
            ->assertJsonMissingPath('user.password');
    }

    public function test_reset_password_command_lets_the_account_sign_in_with_the_new_password(): void
    {
        $user = $this->user('Admin');

        $this->artisan('minimart:reset-password', ['username' => $user->username])
            ->expectsQuestion('New password (at least 8 characters)', 'new-secret-123')
            ->expectsQuestion('Confirm new password', 'new-secret-123')
            ->assertSuccessful();

        $this->postJson('/api/login', ['username' => $user->username, 'password' => 'demo-password'])->assertUnprocessable();
        $this->postJson('/api/login', ['username' => $user->username, 'password' => 'new-secret-123'])->assertOk();
    }

    public function test_reset_password_command_keeps_the_old_password_when_confirmation_differs(): void
    {
        $user = $this->user('Admin');

        $this->artisan('minimart:reset-password', ['username' => $user->username])
            ->expectsQuestion('New password (at least 8 characters)', 'new-secret-123')
            ->expectsQuestion('Confirm new password', 'something-else')
            ->assertFailed();

        $this->postJson('/api/login', ['username' => $user->username, 'password' => 'demo-password'])->assertOk();
    }

    public function test_cashier_cannot_create_a_product(): void
    {
        $this->actingAs($this->user('Cashier'))
            ->postJson('/api/products', [])
            ->assertForbidden();
    }

    public function test_product_creation_records_opening_stock(): void
    {
        $user = $this->user('Manager');
        $category = Category::create(['category_name' => 'Drinks']);

        $response = $this->actingAs($user)->postJson('/api/products', [
            'category_id' => $category->category_id,
            'product_name' => 'Water',
            'barcode' => '1000001',
            'cost_price' => 0.25,
            'selling_price' => 0.5,
            'stock_quantity' => 4.5,
            'minimum_stock' => 1,
            'unit' => 'bottle',
            'status' => 'active',
        ])->assertCreated();

        $this->assertDatabaseHas('products', ['product_id' => $response->json('data.product_id'), 'stock_quantity' => 4.5]);
        $this->assertDatabaseHas('stock_movements', ['product_id' => $response->json('data.product_id'), 'movement_type' => 'adjustment_in', 'quantity' => 4.5]);
    }

    public function test_checkout_uses_database_prices_and_replays_an_idempotent_request_once(): void
    {
        $user = $this->user('Cashier');
        $category = Category::create(['category_name' => 'Pantry']);
        $product = Product::create([
            'category_id' => $category->category_id,
            'product_name' => 'Rice',
            'barcode' => '2000001',
            'cost_price' => 1,
            'selling_price' => 2,
            'stock_quantity' => 10,
            'minimum_stock' => 1,
            'unit' => 'bag',
            'status' => 'active',
        ]);
        $payload = [
            'currency' => 'USD',
            'exchange_rate' => 4000,
            'items' => [['product_id' => $product->product_id, 'quantity' => 3, 'unit_price' => 0.01]],
            'payments' => [['payment_method' => 'cash', 'amount' => 20, 'currency' => 'USD']],
        ];

        $key = 'test-checkout-'.bin2hex(random_bytes(8));
        $first = $this->actingAs($user)->withHeader('Idempotency-Key', $key)->postJson('/api/sales', $payload)->assertCreated();
        $replay = $this->actingAs($user)->withHeader('Idempotency-Key', $key)->postJson('/api/sales', $payload)->assertOk();

        $this->assertSame($first->json('data.sale_id'), $replay->json('data.sale_id'));
        $this->assertEquals(6.0, (float) $first->json('data.total_amount'));
        $this->assertEquals(14.0, (float) $first->json('receipt.change'));
        $this->assertEquals(7.0, (float) Product::findOrFail($product->product_id)->stock_quantity);
        $this->assertDatabaseCount('sales', 1);
        $this->assertDatabaseCount('stock_movements', 1);
    }

    public function test_product_search_finds_an_active_product_by_its_stored_barcode(): void
    {
        $user = $this->user('Cashier');
        $category = Category::create(['category_name' => 'Beverages']);
        $product = Product::create([
            'category_id' => $category->category_id,
            'product_name' => 'Orange Juice',
            'barcode' => '4006381333931',
            'cost_price' => 0.5,
            'selling_price' => 0.75,
            'stock_quantity' => 8,
            'minimum_stock' => 1,
            'unit' => 'pack',
            'status' => 'active',
        ]);

        $this->actingAs($user)
            ->getJson('/api/products?search=4006381333931&status=active&per_page=10')
            ->assertOk()
            ->assertJsonPath('data.0.product_id', $product->product_id)
            ->assertJsonPath('data.0.barcode', '4006381333931')
            ->assertJsonPath('data.0.stock_quantity', '8.000');
    }

    public function test_checkout_rejects_insufficient_stock_without_creating_a_sale(): void
    {
        $user = $this->user('Cashier');
        $category = Category::create(['category_name' => 'Snacks']);
        $product = Product::create([
            'category_id' => $category->category_id,
            'product_name' => 'Crackers',
            'barcode' => '5000001',
            'cost_price' => 0.5,
            'selling_price' => 1,
            'stock_quantity' => 2,
            'minimum_stock' => 1,
            'unit' => 'pack',
            'status' => 'active',
        ]);

        $this->actingAs($user)
            ->withHeader('Idempotency-Key', 'stock-check-'.bin2hex(random_bytes(4)))
            ->postJson('/api/sales', [
                'currency' => 'USD',
                'exchange_rate' => 4000,
                'items' => [['product_id' => $product->product_id, 'quantity' => 3]],
                'payments' => [['payment_method' => 'cash', 'amount' => 3, 'currency' => 'USD']],
            ])
            ->assertUnprocessable()
            ->assertJsonFragment(['message' => 'Insufficient stock for Crackers.']);

        $this->assertDatabaseCount('sales', 0);
        $this->assertEquals(2, (float) Product::findOrFail($product->product_id)->stock_quantity);
        $this->assertDatabaseCount('stock_movements', 0);
    }

    public function test_checkout_records_split_cash_and_bank_transfer_payments(): void
    {
        $user = $this->user('Cashier');
        $category = Category::create(['category_name' => 'Snacks']);
        $product = Product::create([
            'category_id' => $category->category_id,
            'product_name' => 'Crackers',
            'barcode' => '3000001',
            'cost_price' => 1,
            'selling_price' => 2,
            'stock_quantity' => 5,
            'minimum_stock' => 1,
            'unit' => 'pack',
            'status' => 'active',
        ]);
        $payload = [
            'currency' => 'USD',
            'exchange_rate' => 4000,
            'items' => [['product_id' => $product->product_id, 'quantity' => 3]],
            'payments' => [
                ['payment_method' => 'cash', 'amount' => 2, 'currency' => 'USD'],
                ['payment_method' => 'bank_transfer', 'amount' => 4, 'currency' => 'USD', 'transaction_reference' => 'BANK-3001'],
            ],
        ];

        $this->actingAs($user)
            ->withHeader('Idempotency-Key', 'split-'.bin2hex(random_bytes(8)))
            ->postJson('/api/sales', $payload)
            ->assertCreated()
            ->assertJsonCount(2, 'data.payments')
            ->assertJsonPath('data.payments.0.payment_method', 'cash')
            ->assertJsonPath('data.payments.0.amount', '2.00')
            ->assertJsonPath('data.payments.1.payment_method', 'bank_transfer')
            ->assertJsonPath('data.payments.1.payment_status', 'completed')
            ->assertJsonPath('data.payments.1.transaction_reference', 'BANK-3001');

        $this->assertDatabaseCount('payments', 2);
        $this->assertDatabaseHas('payments', ['payment_method' => 'cash', 'amount' => 2, 'payment_status' => 'completed']);
        $this->assertDatabaseHas('payments', ['payment_method' => 'bank_transfer', 'amount' => 4, 'payment_status' => 'completed', 'transaction_reference' => 'BANK-3001']);
    }

    public function test_checkout_can_record_a_card_tender_from_the_store_terminal(): void
    {
        $user = $this->user('Cashier');
        $category = Category::create(['category_name' => 'Household']);
        $product = Product::create([
            'category_id' => $category->category_id,
            'product_name' => 'Soap',
            'barcode' => '3000002',
            'cost_price' => 0.5,
            'selling_price' => 1.25,
            'stock_quantity' => 4,
            'minimum_stock' => 1,
            'unit' => 'bar',
            'status' => 'active',
        ]);

        $payload = [
            'currency' => 'USD',
            'exchange_rate' => 4000,
            'items' => [['product_id' => $product->product_id, 'quantity' => 2]],
            'payments' => [['payment_method' => 'card', 'amount' => 2.5, 'currency' => 'USD']],
        ];

        $this->actingAs($user)
            ->withHeader('Idempotency-Key', 'card-unapproved-'.bin2hex(random_bytes(4)))
            ->postJson('/api/sales', $payload)
            ->assertUnprocessable()
            ->assertJsonFragment(['message' => 'Confirm the card payment was approved on the store terminal.']);

        $payload['payments'][0]['terminal_approved'] = true;
        $this->actingAs($user)
            ->withHeader('Idempotency-Key', 'card-checkout-'.bin2hex(random_bytes(4)))
            ->postJson('/api/sales', $payload)
            ->assertCreated()
            ->assertJsonPath('data.payments.0.payment_method', 'card')
            ->assertJsonPath('data.payments.0.payment_status', 'completed');

        $this->assertDatabaseHas('payments', [
            'payment_method' => 'card',
            'amount' => 2.5,
            'payment_status' => 'completed',
        ]);
        $this->assertEquals(2, (float) Product::findOrFail($product->product_id)->stock_quantity);
    }

    public function test_dynamic_khqr_waits_for_bakong_before_completing_sale_or_deducting_stock(): void
    {
        $this->configureBakong();
        $user = $this->user('Cashier');
        $category = Category::create(['category_name' => 'Drinks']);
        $product = Product::create([
            'category_id' => $category->category_id,
            'product_name' => 'Soda',
            'barcode' => '4000001',
            'cost_price' => 1,
            'selling_price' => 2,
            'stock_quantity' => 5,
            'minimum_stock' => 1,
            'unit' => 'can',
            'status' => 'active',
        ]);
        $payload = [
            'currency' => 'USD',
            'exchange_rate' => 4000,
            'items' => [['product_id' => $product->product_id, 'quantity' => 3]],
        ];

        $started = $this->actingAs($user)
            ->withHeader('Idempotency-Key', 'khqr-start-'.bin2hex(random_bytes(4)))
            ->postJson('/api/sales/khqr', $payload)
            ->assertCreated()
            ->assertJsonPath('data.status', 'pending')
            ->assertJsonPath('payment.payment_status', 'pending')
            ->assertJsonPath('payment.amount', '6.00');

        $paymentId = $started->json('payment.payment_id');
        $qr = $started->json('payment.qr_payload');
        $this->assertStringContainsString('010212', $qr);
        $this->assertStringContainsString('5303840', $qr);
        $this->assertStringContainsString('54046.00', $qr);
        $this->assertDatabaseHas('payments', [
            'payment_id' => $paymentId,
            'transaction_reference' => md5($qr),
            'payment_status' => 'pending',
        ]);
        $this->assertEquals(5.0, (float) Product::findOrFail($product->product_id)->stock_quantity);
        $this->assertDatabaseCount('stock_movements', 0);

        Http::fake([
            'https://sit-api-bakong.nbc.gov.kh/v1/check_transaction_by_md5' => Http::response([
                'responseCode' => 0,
                'responseMessage' => 'Getting transaction successfully.',
                'data' => [
                    'hash' => str_repeat('a', 64),
                    'fromAccountId' => 'customer@bank',
                    'toAccountId' => 'minimart@devb',
                    'currency' => 'USD',
                    'amount' => 6,
                ],
            ], 200),
        ]);

        $this->actingAs($user)
            ->postJson('/api/payments/'.$paymentId.'/verify')
            ->assertOk()
            ->assertJsonPath('status', 'paid')
            ->assertJsonPath('data.status', 'completed');
        $this->actingAs($user)
            ->postJson('/api/payments/'.$paymentId.'/verify')
            ->assertOk()
            ->assertJsonPath('status', 'paid');

        $this->assertEquals(2.0, (float) Product::findOrFail($product->product_id)->stock_quantity);
        $this->assertDatabaseCount('stock_movements', 1);
        $this->assertDatabaseHas('payments', [
            'payment_id' => $paymentId,
            'payment_status' => 'paid',
            'provider_reference' => str_repeat('a', 64),
        ]);
        Http::assertSent(fn ($request) => $request->hasHeader('Authorization', 'Bearer test-bakong-token')
            && $request['md5'] === md5($qr));
    }

    public function test_dynamic_khqr_rejects_a_provider_amount_mismatch_without_deducting_stock(): void
    {
        $this->configureBakong();
        $user = $this->user('Cashier');
        $category = Category::create(['category_name' => 'Drinks']);
        $product = Product::create([
            'category_id' => $category->category_id,
            'product_name' => 'Juice',
            'barcode' => '4000002',
            'cost_price' => 1,
            'selling_price' => 2,
            'stock_quantity' => 5,
            'minimum_stock' => 1,
            'unit' => 'bottle',
            'status' => 'active',
        ]);
        $started = $this->actingAs($user)
            ->withHeader('Idempotency-Key', 'khqr-mismatch-'.bin2hex(random_bytes(4)))
            ->postJson('/api/sales/khqr', [
                'currency' => 'USD',
                'exchange_rate' => 4000,
                'items' => [['product_id' => $product->product_id, 'quantity' => 2]],
            ])->assertCreated();
        $paymentId = $started->json('payment.payment_id');

        Http::fake([
            'https://sit-api-bakong.nbc.gov.kh/v1/check_transaction_by_md5' => Http::response([
                'responseCode' => 0,
                'data' => [
                    'hash' => str_repeat('b', 64),
                    'fromAccountId' => 'customer@bank',
                    'toAccountId' => 'minimart@devb',
                    'currency' => 'USD',
                    'amount' => 3.996,
                ],
            ], 200),
        ]);

        $this->actingAs($user)
            ->postJson('/api/payments/'.$paymentId.'/verify')
            ->assertOk()
            ->assertJsonPath('status', 'mismatch');
        $this->assertDatabaseHas('sales', ['sale_id' => $started->json('data.sale_id'), 'status' => 'pending']);
        $this->assertEquals(5.0, (float) Product::findOrFail($product->product_id)->stock_quantity);
        $this->assertDatabaseCount('stock_movements', 0);
    }

    public function test_expired_khqr_can_be_retried_without_deducting_stock(): void
    {
        $this->configureBakong();
        $user = $this->user('Cashier');
        $category = Category::create(['category_name' => 'Drinks']);
        $product = Product::create([
            'category_id' => $category->category_id,
            'product_name' => 'Tea',
            'barcode' => '4000004',
            'cost_price' => 1,
            'selling_price' => 2,
            'stock_quantity' => 5,
            'minimum_stock' => 1,
            'unit' => 'bottle',
            'status' => 'active',
        ]);
        $started = $this->actingAs($user)
            ->withHeader('Idempotency-Key', 'khqr-expire-'.bin2hex(random_bytes(4)))
            ->postJson('/api/sales/khqr', [
                'currency' => 'USD',
                'exchange_rate' => 4000,
                'items' => [['product_id' => $product->product_id, 'quantity' => 1]],
            ])->assertCreated();
        $firstId = $started->json('payment.payment_id');
        $firstQr = $started->json('payment.qr_payload');

        Http::fake([
            'https://sit-api-bakong.nbc.gov.kh/v1/check_transaction_by_md5' => Http::response([
                'responseCode' => 1,
                'errorCode' => 1,
                'responseMessage' => 'Transaction could not be found.',
                'data' => null,
            ], 200),
        ]);
        Carbon::setTestNow(now()->addSeconds(301));
        $this->actingAs($user)
            ->postJson('/api/payments/'.$firstId.'/verify')
            ->assertOk()
            ->assertJsonPath('status', 'expired');
        Carbon::setTestNow();

        $retry = $this->actingAs($user)
            ->postJson('/api/payments/'.$firstId.'/retry')
            ->assertCreated()
            ->assertJsonPath('payment.payment_status', 'pending');
        $this->assertNotSame($firstId, $retry->json('payment.payment_id'));
        $this->assertNotSame($firstQr, $retry->json('payment.qr_payload'));
        $this->assertEquals(5.0, (float) Product::findOrFail($product->product_id)->stock_quantity);
        $this->assertDatabaseCount('stock_movements', 0);
        $this->assertDatabaseCount('payments', 2);
    }

    public function test_late_payment_after_cancel_is_flagged_without_completing_or_deducting_stock(): void
    {
        $this->configureBakong();
        $user = $this->user('Cashier');
        $category = Category::create(['category_name' => 'Drinks']);
        $product = Product::create([
            'category_id' => $category->category_id,
            'product_name' => 'Coffee',
            'barcode' => '4000005',
            'cost_price' => 1,
            'selling_price' => 2,
            'stock_quantity' => 5,
            'minimum_stock' => 1,
            'unit' => 'can',
            'status' => 'active',
        ]);
        $started = $this->actingAs($user)
            ->withHeader('Idempotency-Key', 'khqr-cancel-'.bin2hex(random_bytes(4)))
            ->postJson('/api/sales/khqr', [
                'currency' => 'USD',
                'exchange_rate' => 4000,
                'items' => [['product_id' => $product->product_id, 'quantity' => 1]],
            ])->assertCreated();
        $paymentId = $started->json('payment.payment_id');

        Http::fake([
            'https://sit-api-bakong.nbc.gov.kh/v1/check_transaction_by_md5' => Http::sequence()
                ->push(['responseCode' => 1, 'errorCode' => 1, 'data' => null], 200)
                ->push(['responseCode' => 0, 'data' => [
                    'hash' => str_repeat('c', 64),
                    'fromAccountId' => 'customer@bank',
                    'toAccountId' => 'minimart@devb',
                    'currency' => 'USD',
                    'amount' => 2,
                ]], 200),
        ]);
        $this->actingAs($user)
            ->postJson('/api/payments/'.$paymentId.'/cancel')
            ->assertOk()
            ->assertJsonPath('status', 'cancelled');
        $this->actingAs($user)
            ->postJson('/api/payments/'.$paymentId.'/verify')
            ->assertOk()
            ->assertJsonPath('status', 'duplicate_paid');

        $this->assertDatabaseHas('sales', ['sale_id' => $started->json('data.sale_id'), 'status' => 'cancelled']);
        $this->assertEquals(5.0, (float) Product::findOrFail($product->product_id)->stock_quantity);
        $this->assertDatabaseCount('stock_movements', 0);
    }

    public function test_khqr_is_disabled_until_bakong_credentials_are_configured(): void
    {
        config(['bakong.account_id' => null, 'bakong.api_token' => null]);
        $user = $this->user('Cashier');
        $category = Category::create(['category_name' => 'Drinks']);
        $product = Product::create([
            'category_id' => $category->category_id,
            'product_name' => 'Water',
            'barcode' => '4000003',
            'cost_price' => 0.1,
            'selling_price' => 0.25,
            'stock_quantity' => 5,
            'minimum_stock' => 1,
            'unit' => 'bottle',
            'status' => 'active',
        ]);

        $this->actingAs($user)
            ->withHeader('Idempotency-Key', 'khqr-no-credentials-'.bin2hex(random_bytes(4)))
            ->postJson('/api/sales/khqr', [
                'currency' => 'USD',
                'exchange_rate' => 4000,
                'items' => [['product_id' => $product->product_id, 'quantity' => 1]],
            ])
            ->assertStatus(503)
            ->assertJsonFragment(['message' => 'KHQR is not configured. Set BAKONG_ACCOUNT_ID and BAKONG_API_TOKEN in backend/.env.']);
        $this->assertDatabaseCount('sales', 0);
        $this->assertEquals(5.0, (float) Product::findOrFail($product->product_id)->stock_quantity);
    }

    public function test_dynamic_khqr_encodes_khr_currency_and_integer_riel_amount(): void
    {
        $this->configureBakong();
        $user = $this->user('Cashier');
        $category = Category::create(['category_name' => 'Drinks']);
        $product = Product::create([
            'category_id' => $category->category_id,
            'product_name' => 'Water',
            'barcode' => '4000006',
            'cost_price' => 0.1,
            'selling_price' => 0.25,
            'stock_quantity' => 5,
            'minimum_stock' => 1,
            'unit' => 'bottle',
            'status' => 'active',
        ]);

        $response = $this->actingAs($user)
            ->withHeader('Idempotency-Key', 'khqr-khr-'.bin2hex(random_bytes(4)))
            ->postJson('/api/sales/khqr', [
                'currency' => 'KHR',
                'exchange_rate' => 4000,
                'items' => [['product_id' => $product->product_id, 'quantity' => 2]],
            ])
            ->assertCreated()
            ->assertJsonPath('payment.currency', 'KHR')
            ->assertJsonPath('payment.amount', '2000.00');

        $qr = $response->json('payment.qr_payload');
        $this->assertStringContainsString('5303116', $qr);
        $this->assertStringContainsString('54042000', $qr);
        $this->assertEquals(5.0, (float) Product::findOrFail($product->product_id)->stock_quantity);
        $this->assertDatabaseCount('stock_movements', 0);
    }

    public function test_repeated_purchase_key_does_not_add_stock_twice(): void
    {
        $user = $this->user('Manager');
        $category = Category::create(['category_name' => 'Staples']);
        $supplier = Supplier::create(['supplier_name' => 'Local Wholesale']);
        $product = Product::create([
            'category_id' => $category->category_id,
            'product_name' => 'Beans',
            'cost_price' => 0.5,
            'selling_price' => 1,
            'stock_quantity' => 0,
            'minimum_stock' => 1,
            'unit' => 'pack',
            'status' => 'active',
        ]);
        $payload = [
            'supplier_id' => $supplier->supplier_id,
            'currency' => 'USD',
            'exchange_rate' => 4000,
            'items' => [['product_id' => $product->product_id, 'quantity' => 4, 'unit_cost' => 0.5]],
        ];

        $key = 'test-purchase-'.bin2hex(random_bytes(8));
        $first = $this->actingAs($user)->withHeader('Idempotency-Key', $key)->postJson('/api/purchases', $payload)->assertCreated();
        $replay = $this->actingAs($user)->withHeader('Idempotency-Key', $key)->postJson('/api/purchases', $payload)->assertOk();

        $this->assertSame($first->json('data.purchase_id'), $replay->json('data.purchase_id'));
        $this->assertEquals(4.0, (float) Product::findOrFail($product->product_id)->stock_quantity);
        $this->assertDatabaseCount('purchases', 1);
        $this->assertDatabaseCount('stock_movements', 1);
    }

    private function user(string $roleName): User
    {
        $role = Role::firstOrCreate(['role_name' => $roleName]);
        return User::create([
            'role_id' => $role->role_id,
            'full_name' => 'Test '.$roleName,
            'username' => strtolower($roleName).'-'.bin2hex(random_bytes(3)),
            'password' => 'demo-password',
            'status' => 'active',
        ]);
    }

    private function configureBakong(): void
    {
        config(['bakong' => [
            'base_url' => 'https://sit-api-bakong.nbc.gov.kh',
            'api_token' => 'test-bakong-token',
            'account_id' => 'minimart@devb',
            'merchant_id' => null,
            'acquiring_bank' => null,
            'merchant_name' => 'MiniMart',
            'merchant_city' => 'Phnom Penh',
            'merchant_category_code' => '5999',
            'expiration_seconds' => 300,
        ]]);
    }

    private function createSchema(): void
    {
        Schema::create('roles', function (Blueprint $table) { $table->bigIncrements('role_id'); $table->string('role_name')->unique(); $table->text('description')->nullable(); $table->timestamps(); });
        Schema::create('users', function (Blueprint $table) { $table->bigIncrements('user_id'); $table->unsignedBigInteger('role_id'); $table->string('full_name'); $table->string('username')->unique(); $table->string('email')->nullable()->unique(); $table->string('password'); $table->string('phone')->nullable(); $table->string('status')->default('active'); $table->timestamps(); });
        Schema::create('categories', function (Blueprint $table) { $table->bigIncrements('category_id'); $table->string('category_name')->unique(); $table->text('description')->nullable(); $table->timestamps(); });
        Schema::create('products', function (Blueprint $table) { $table->bigIncrements('product_id'); $table->unsignedBigInteger('category_id'); $table->string('product_name'); $table->string('barcode')->nullable()->unique(); $table->text('description')->nullable(); $table->decimal('cost_price', 12, 2)->default(0); $table->decimal('selling_price', 12, 2)->default(0); $table->decimal('stock_quantity', 12, 3)->default(0); $table->decimal('minimum_stock', 12, 3)->default(0); $table->string('unit', 30)->default('piece'); $table->string('status', 20)->default('active'); $table->timestamps(); });
        Schema::create('customers', function (Blueprint $table) { $table->bigIncrements('customer_id'); $table->string('customer_name'); $table->string('phone')->nullable(); $table->string('email')->nullable(); $table->text('address')->nullable(); $table->timestamps(); });
        Schema::create('suppliers', function (Blueprint $table) { $table->bigIncrements('supplier_id'); $table->string('supplier_name'); $table->string('contact_person')->nullable(); $table->string('phone')->nullable(); $table->string('email')->nullable(); $table->text('address')->nullable(); $table->timestamps(); });
        Schema::create('purchases', function (Blueprint $table) { $table->bigIncrements('purchase_id'); $table->unsignedBigInteger('supplier_id'); $table->unsignedBigInteger('user_id'); $table->dateTime('purchase_date'); $table->decimal('total_amount', 12, 2); $table->char('currency', 3); $table->decimal('exchange_rate', 12, 4); $table->string('status', 30); $table->timestamps(); });
        Schema::create('purchase_items', function (Blueprint $table) { $table->bigIncrements('purchase_item_id'); $table->unsignedBigInteger('purchase_id'); $table->unsignedBigInteger('product_id'); $table->decimal('quantity', 12, 3); $table->decimal('unit_cost', 12, 2); $table->decimal('subtotal', 12, 2); $table->timestamps(); });
        Schema::create('sales', function (Blueprint $table) { $table->bigIncrements('sale_id'); $table->unsignedBigInteger('customer_id')->nullable(); $table->unsignedBigInteger('user_id'); $table->string('invoice_number')->unique(); $table->dateTime('sale_date'); $table->decimal('subtotal', 12, 2); $table->decimal('discount', 12, 2); $table->decimal('tax', 12, 2); $table->decimal('total_amount', 12, 2); $table->char('currency', 3); $table->decimal('exchange_rate', 12, 4); $table->string('status', 30); $table->timestamps(); });
        Schema::create('sale_items', function (Blueprint $table) { $table->bigIncrements('sale_item_id'); $table->unsignedBigInteger('sale_id'); $table->unsignedBigInteger('product_id'); $table->decimal('quantity', 12, 3); $table->decimal('unit_price', 12, 2); $table->decimal('unit_cost', 12, 2); $table->decimal('subtotal', 12, 2); $table->timestamps(); });
        Schema::create('payments', function (Blueprint $table) { $table->bigIncrements('payment_id'); $table->unsignedBigInteger('sale_id'); $table->string('payment_method', 30); $table->decimal('amount', 12, 2); $table->char('currency', 3); $table->decimal('exchange_rate', 12, 4); $table->string('payment_status', 30); $table->string('transaction_reference')->nullable(); $table->text('qr_payload')->nullable(); $table->string('provider_reference', 100)->nullable()->unique(); $table->dateTime('expires_at')->nullable(); $table->dateTime('paid_at')->nullable(); $table->dateTime('payment_date'); $table->timestamps(); });
        Schema::create('stock_movements', function (Blueprint $table) { $table->bigIncrements('movement_id'); $table->unsignedBigInteger('product_id'); $table->unsignedBigInteger('user_id'); $table->string('movement_type', 30); $table->decimal('quantity', 12, 3); $table->string('reference_type', 30)->nullable(); $table->unsignedBigInteger('reference_id')->nullable(); $table->text('note')->nullable(); $table->dateTime('movement_date')->useCurrent(); $table->timestamps(); });
    }
}
