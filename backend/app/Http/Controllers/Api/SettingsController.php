<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;

class SettingsController extends Controller
{
    public function storeInfo()
    {
        return response()->json(['data' => $this->values()]);
    }

    public function __invoke()
    {
        return response()->json(['data' => $this->values()]);
    }

    private function values(): array
    {
        return [
            'store_name' => config('minimart.store_name'),
            'store_address' => config('minimart.store_address'),
            'store_phone' => config('minimart.store_phone'),
            'default_currency' => config('minimart.default_currency'),
            'exchange_rate' => config('minimart.exchange_rate'),
            'tax_rate' => config('minimart.tax_rate'),
        ];
    }
}
