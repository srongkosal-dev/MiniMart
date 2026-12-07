# MiniMart POS

MiniMart POS is a responsive point of sale and store management application for small grocery shops and mini-marts. It uses Laravel 12, React, Vite, Axios, and the existing MariaDB database.

## One-click start

After the first-time [setup](#setup), you don't need any terminal:

- **`start-minimart.bat`**: double-click to start the XAMPP database (if it isn't already running), build the latest screens, start the app, and open http://localhost:8010 in your browser. If it's already running, it just opens the browser.
- **`stop-minimart.bat`**: stops the app. It also shuts down the database if `start-minimart.bat` started it. A MySQL started from the XAMPP Control Panel is left running.
- **`add-desktop-icon.bat`**: run once to put a **MiniMart POS** icon on the desktop.

MiniMart runs on port 8010, so it can run alongside the Coffee Shop POS (ports 8000 and 4173). The launcher uses `C:\xampp\php\php.exe` with XAMPP's own `php.ini`, even if `PHPRC` points to another PHP setup.

## Start here

- [Project structure and development guide](docs/PROJECT_STRUCTURE.md) - where the main code lives and how a request moves through the app.
- [Full database ER diagram](docs/ER_DIAGRAM.md) - all 12 application tables, columns, keys, and relationships.
- [Setup and database safety](#setup) - install dependencies and start the app without resetting the existing database.
- [API overview](#api-overview) - routes and access levels.
- [Testing](#tests) - run the backend feature tests against the isolated test database.

The application code is in `backend/`. Keep local configuration in `backend/.env`; never commit it or paste its secret values into project documentation.

## Existing database

The application uses the already-created `minimart_pos` database and its 12 tables: `roles`, `users`, `categories`, `products`, `suppliers`, `purchases`, `purchase_items`, `customers`, `sales`, `sale_items`, `payments`, and `stock_movements`.

The schema uses custom key names such as `product_id` and `sale_id`; the Eloquent models map them directly. **Do not run the general `php artisan migrate` command against this database.** The Laravel starter migrations describe different `users` and `sessions` tables and there is no migration history table in the existing database. The app uses local file sessions and cache so it does not need to add those tables.

`RolesSeeder` safely inserts the `Admin`, `Manager`, and `Cashier` roles if they do not already exist. It does not create fake employees or sample sales.

## Requirements

- PHP 8.2+ with PDO MySQL, OpenSSL, and Laravel extensions
- Composer
- Node.js 20+
- MariaDB/MySQL with the existing `minimart_pos` schema

## Setup

1. Keep the existing `backend/.env`. Confirm its database connection settings point to the existing database; do not publish that file.
2. Install PHP dependencies if needed:

   ```powershell
   cd D:\MiniMart\backend
   composer install
   ```

3. Install frontend dependencies and build the app:

   ```powershell
   npm install
   npm run build
   ```

4. Add the required roles. This is safe to run repeatedly and does not run migrations:

   ```powershell
   C:\xampp\php\php.exe artisan db:seed --class=RolesSeeder
   ```

5. Create the first administrator interactively. The password is entered as a hidden prompt and stored hashed:

   ```powershell
   C:\xampp\php\php.exe artisan minimart:create-admin
   ```

6. Start Laravel:

   ```powershell
   C:\xampp\php\php.exe artisan serve
   ```

   Open the URL printed by Artisan. For frontend hot reload, run `npm run dev` in a second terminal while Laravel serves the page.

## Configuration

The existing `.env` remains local and is not checked into source control. The database connection is read by Laravel from it. An app key is required for encrypted session cookies.

Store settings can be set in `backend/.env` with:

```dotenv
STORE_NAME="MiniMart"
STORE_ADDRESS=""
STORE_PHONE=""
POS_DEFAULT_CURRENCY=USD
POS_KHR_PER_USD=4000
POS_TAX_RATE=0
MINIMART_SESSION_DRIVER=file
MINIMART_CACHE_STORE=file
```

Product prices are stored in USD. A KHR checkout converts prices using the exchange rate submitted for that sale and saves the rate with the transaction. Dashboard sales and revenue reports normalize KHR transactions to USD. Local sessions and file cache are used because the supplied schema has no Laravel session/cache tables. For multiple app servers, configure a shared session/cache service before deployment.

## Features

- Session login/logout with hashed passwords, active account checks, and role authorization
- Database-backed dashboard metrics, revenue charts, best sellers, and stock alerts
- Product, category, supplier, customer, and employee management
- Search, filters, and pagination for catalog and transaction lists
- Purchase receiving in a database transaction; repeated purchase requests are idempotent
- Inventory history and authorized stock adjustments with movement records
- POS checkout with server-verified prices/stock, locked products, idempotent requests, USD/KHR, manager discounts, and cash/bank/other tenders
- Split tender checkout with live balance/change calculation; overpayment is accepted only in the final cash row
- Dynamic KHQR with an exact server-calculated amount, a time-limited QR, Bakong API verification, and stock deduction only after verified payment
- Sales history, receipt printing, and authorized voids that restore stock
- Sales, product, payment, purchase, inventory, and cashier reports with CSV export
- English and Khmer receipt labels

## API overview

All API routes use the same-origin web session and return JSON. Laravel provides the CSRF token on the main page and Axios sends it on writes.

| Area                    | Routes                                                                                                                      | Access                                                                    |
| ----------------------- | --------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------- |
| Authentication          | `POST /api/login`, `POST /api/logout`, `GET /api/me`                                                                        | Public login; authenticated session for the rest                          |
| Dashboard               | `GET /api/dashboard`                                                                                                        | Admin, manager                                                            |
| Products and categories | `GET/POST/PUT/DELETE /api/products`, `/api/categories`                                                                      | Read for signed-in users; writes for admin, manager                       |
| Suppliers               | `GET/POST/PUT/DELETE /api/suppliers`                                                                                        | Admin, manager                                                            |
| Customers               | `GET/POST/PUT/DELETE /api/customers`                                                                                        | Read for signed-in users; add also available to cashier                   |
| Purchases               | `GET/POST /api/purchases`, `GET /api/purchases/{id}`                                                                        | Admin, manager                                                            |
| Inventory               | `GET /api/inventory`, `POST /api/inventory/adjustments`                                                                     | Admin, manager                                                            |
| POS and sales           | `POST /api/sales`, `GET /api/sales`, `GET /api/sales/{id}`, `POST /api/sales/{id}/void`                                     | Signed-in; cashiers see their own sales; void for admin, manager          |
| Dynamic KHQR            | `POST /api/sales/khqr`, `POST /api/payments/{id}/verify`, `POST /api/payments/{id}/retry`, `POST /api/payments/{id}/cancel` | Signed-in cashier, manager, or admin; cashiers can manage their own sales |
| Payment records         | `GET /api/payments`                                                                                                         | Admin, manager                                                            |
| Reports                 | `GET /api/reports?type=sales&from=YYYY-MM-DD&to=YYYY-MM-DD`                                                                 | Admin, manager                                                            |
| Employees               | `GET/POST/PUT/DELETE /api/employees`, `GET /api/employees/roles`                                                            | Admin                                                                     |
| Store details           | `GET /api/store-info`, `GET /api/settings`                                                                                  | Signed-in; settings view for admin                                        |

Checkout and purchase writes require an `Idempotency-Key` header. The app generates one for each request and reuses it for an unchanged retry. The file-backed key store suits a single-server XAMPP setup.

## Tests

Run backend feature tests with:

```powershell
C:\xampp\php\php.exe artisan test
```

Tests use an isolated in-memory SQLite schema and do not connect to or modify the `minimart_pos` database.

## Dynamic KHQR setup

The backend builds a dynamic KHQR payload from the saved invoice, exact total, and selected USD/KHR currency, then checks payment status with the official Bakong Open API `POST /v1/check_transaction_by_md5` endpoint. The QR payload is generated server-side using the NBC KHQR format; a browser QR encoder only renders that returned payload. A QR being displayed never marks a payment successful. Bakong must confirm the amount, currency, and recipient account before the app completes the sale or deducts stock.

The existing `payments` table was inspected and only these four nullable KHQR fields were added: `qr_payload`, `provider_reference`, `expires_at`, and `paid_at`. For another existing installation, add only any missing fields with this command (it does not run Laravel starter migrations, drop data, or recreate tables):

```powershell
cd D:\MiniMart\backend
C:\xampp\php\php.exe artisan minimart:ensure-khqr-schema
```

Real provider access must be configured in the local `backend/.env`. Start with the Bakong SIT endpoint and credentials issued for your registered account:

```dotenv
BAKONG_API_BASE_URL=https://sit-api-bakong.nbc.gov.kh
BAKONG_API_TOKEN=your_server_side_bakong_token
BAKONG_ACCOUNT_ID=your_registered_bakong_account_id
BAKONG_MERCHANT_NAME="MiniMart"
BAKONG_MERCHANT_CITY="Phnom Penh"
BAKONG_MCC=5999
BAKONG_QR_EXPIRATION_SECONDS=300
```

Use `BAKONG_MERCHANT_ID` and `BAKONG_ACQUIRING_BANK` together only when your provider-issued account uses the corporate merchant KHQR format. Keep the token only in Laravel's server environment; it is never returned to React. Expiration must be between 60 and 600 seconds. KHR QR totals must be whole riel. To accept live payments, obtain a commercial-bank registered Bakong merchant/settlement account and a production Open API token, then change the base URL to the production endpoint specified by NBC. No real Bakong credentials are present in this workspace, so live KHQR initiation remains disabled until these settings are provided.

The app offers no mock or manual confirmation endpoint. Automated tests use Laravel's HTTP fake only inside the test process to exercise provider-response handling; this does not enable a fake payment mode in the app. Cash and other existing checkout methods continue through the original sale endpoint. KHQR is one tender for the exact total and cannot be split with cash.

Provider references: [NBC QR Payment Integration guide](https://bakong.nbc.gov.kh/en/download/KHQR/integration/QR%20Payment%20Integration.pdf), [Bakong Open API document](https://bakong.nbc.gov.kh/download/KHQR/integration/Bakong%20Open%20API%20Document.pdf), and [NBC KHQR SDK document](https://bakong.nbc.gov.kh/en/download/KHQR/integration/KHQR%20SDK%20Document.pdf).

## Current schema limits

- Products have no image column, so product image upload is not enabled.
- The schema has no persistent columns for cash tendered/change or a settings table. The receipt shows tender/change after checkout; store settings are configured in `.env`.
- Sale voiding reverses stock and marks payment rows voided; it does not issue a bank/KHQR refund.
- Report export is CSV. PDF and Excel export are not configured.

No tables were dropped or recreated. The existing `payments` table received only the four additive fields needed for dynamic KHQR.

## Development status

Refunds for an already received provider payment, persistent tender/change history, and automatic Bakong token renewal remain outside this implementation.
