<?php

return [
    'base_url' => rtrim((string) env('BAKONG_API_BASE_URL', 'https://sit-api-bakong.nbc.gov.kh'), '/'),
    'api_token' => env('BAKONG_API_TOKEN'),
    'account_id' => env('BAKONG_ACCOUNT_ID'),
    'merchant_id' => env('BAKONG_MERCHANT_ID'),
    'acquiring_bank' => env('BAKONG_ACQUIRING_BANK'),
    'merchant_name' => env('BAKONG_MERCHANT_NAME', env('STORE_NAME', 'MiniMart')),
    'merchant_city' => env('BAKONG_MERCHANT_CITY', 'Phnom Penh'),
    'merchant_category_code' => env('BAKONG_MCC', '5999'),
    'expiration_seconds' => (int) env('BAKONG_QR_EXPIRATION_SECONDS', 300),
];
