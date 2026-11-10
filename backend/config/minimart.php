<?php

return [
    'store_name' => env('STORE_NAME', env('APP_NAME', 'MiniMart')),
    'store_address' => env('STORE_ADDRESS', ''),
    'store_phone' => env('STORE_PHONE', ''),
    'default_currency' => env('POS_DEFAULT_CURRENCY', 'USD'),
    'exchange_rate' => (float) env('POS_KHR_PER_USD', 4000),
    'tax_rate' => (float) env('POS_TAX_RATE', 0),
];
