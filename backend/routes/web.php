<?php

use App\Http\Controllers\Api\AuthController;
use App\Http\Controllers\Api\CategoryController;
use App\Http\Controllers\Api\CustomerController;
use App\Http\Controllers\Api\DashboardController;
use App\Http\Controllers\Api\EmployeeController;
use App\Http\Controllers\Api\InventoryController;
use App\Http\Controllers\Api\PaymentController;
use App\Http\Controllers\Api\ProductController;
use App\Http\Controllers\Api\PurchaseController;
use App\Http\Controllers\Api\ReportController;
use App\Http\Controllers\Api\SaleController;
use App\Http\Controllers\Api\SettingsController;
use App\Http\Controllers\Api\SupplierController;
use Illuminate\Support\Facades\Route;

Route::prefix('api')->group(function () {
    Route::get('/csrf-token', [AuthController::class, 'csrfToken']);
    Route::post('/login', [AuthController::class, 'login'])->middleware('throttle:10,1');

    Route::middleware('auth')->group(function () {
        Route::post('/logout', [AuthController::class, 'logout']);
        Route::get('/me', [AuthController::class, 'me']);
        Route::get('/store-info', [SettingsController::class, 'storeInfo']);

        Route::get('/dashboard', DashboardController::class)->middleware('role:admin,administrator,manager');

        Route::get('/products', [ProductController::class, 'index']);
        Route::get('/products/{id}', [ProductController::class, 'show']);
        Route::middleware('role:admin,administrator,manager')->group(function () {
            Route::post('/products', [ProductController::class, 'store']);
            Route::put('/products/{id}', [ProductController::class, 'update']);
            Route::delete('/products/{id}', [ProductController::class, 'destroy']);
        });

        Route::get('/categories', [CategoryController::class, 'index']);
        Route::get('/categories/{id}', [CategoryController::class, 'show']);
        Route::get('/categories/{id}/products', [CategoryController::class, 'products'])->middleware('role:admin,administrator,manager');
        Route::middleware('role:admin,administrator,manager')->group(function () {
            Route::post('/categories', [CategoryController::class, 'store']);
            Route::put('/categories/{id}', [CategoryController::class, 'update']);
            Route::delete('/categories/{id}', [CategoryController::class, 'destroy']);
        });

        Route::middleware('role:admin,administrator,manager')->prefix('suppliers')->group(function () {
            Route::get('/', [SupplierController::class, 'index']);
            Route::post('/', [SupplierController::class, 'store']);
            Route::get('/{id}', [SupplierController::class, 'show']);
            Route::get('/{id}/purchases', [SupplierController::class, 'purchases']);
            Route::put('/{id}', [SupplierController::class, 'update']);
            Route::delete('/{id}', [SupplierController::class, 'destroy']);
        });

        Route::prefix('customers')->group(function () {
            Route::get('/', [CustomerController::class, 'index']);
            Route::post('/', [CustomerController::class, 'store'])->middleware('role:admin,administrator,manager,cashier');
            Route::get('/{id}', [CustomerController::class, 'show']);
            Route::get('/{id}/sales', [CustomerController::class, 'sales'])->middleware('role:admin,administrator,manager');
            Route::put('/{id}', [CustomerController::class, 'update'])->middleware('role:admin,administrator,manager');
            Route::delete('/{id}', [CustomerController::class, 'destroy'])->middleware('role:admin,administrator,manager');
        });

        Route::middleware('role:admin,administrator,manager')->prefix('purchases')->group(function () {
            Route::get('/', [PurchaseController::class, 'index']);
            Route::post('/', [PurchaseController::class, 'store']);
            Route::get('/{id}', [PurchaseController::class, 'show']);
        });

        Route::get('/inventory', [InventoryController::class, 'index'])->middleware('role:admin,administrator,manager');
        Route::post('/inventory/adjustments', [InventoryController::class, 'adjust'])->middleware('role:admin,administrator,manager');

        Route::middleware('role:admin,administrator,manager,cashier')->prefix('sales')->group(function () {
            Route::get('/', [SaleController::class, 'index']);
            Route::post('/khqr', [SaleController::class, 'startKhqr'])->middleware('throttle:20,1');
            Route::post('/', [SaleController::class, 'store']);
            Route::get('/{id}', [SaleController::class, 'show']);
            Route::post('/{id}/void', [SaleController::class, 'void'])->middleware('role:admin,administrator,manager');
        });

        Route::middleware('role:admin,administrator,manager')->prefix('payments')->group(function () {
            Route::get('/', [PaymentController::class, 'index']);
        });

        Route::middleware('role:admin,administrator,manager,cashier')->prefix('payments')->group(function () {
            Route::post('/{id}/verify', [PaymentController::class, 'verify'])->middleware('throttle:30,1');
            Route::post('/{id}/retry', [PaymentController::class, 'retry'])->middleware('throttle:10,1');
            Route::post('/{id}/cancel', [PaymentController::class, 'cancel']);
        });

        Route::get('/reports', ReportController::class)->middleware('role:admin,administrator,manager');
        Route::get('/settings', SettingsController::class)->middleware('role:admin,administrator');

        Route::middleware('role:admin,administrator')->prefix('employees')->group(function () {
            Route::get('/roles', [EmployeeController::class, 'roles']);
            Route::get('/', [EmployeeController::class, 'index']);
            Route::post('/', [EmployeeController::class, 'store']);
            Route::get('/{id}', [EmployeeController::class, 'show']);
            Route::put('/{id}', [EmployeeController::class, 'update']);
            Route::delete('/{id}', [EmployeeController::class, 'destroy']);
        });
    });
});

Route::view('/', 'app');
Route::view('/{path}', 'app')->where('path', '^(?!api(?:/|$)).*');
