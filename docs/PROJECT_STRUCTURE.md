# MiniMart POS project map

This guide explains the current project layout and points to the files used for common changes. It describes the existing application; it does not change runtime behavior.

## At a glance

```text
D:\MiniMart\
|-- README.md                 Setup, database safety, features, API, and test instructions
|-- docs/                     Developer guide and database ER diagram
`-- backend/                  Laravel application and React/Vite frontend
    |-- app/                  Laravel models, controllers, middleware, and services
    |-- bootstrap/            Laravel application bootstrap and providers
    |-- config/               Laravel and MiniMart configuration
    |-- database/             Seeders, migrations, factories, and local SQLite test file
    |-- public/               Web entry point and generated Vite build
    |-- resources/            React, CSS, images, and Blade view
    |-- routes/               Web pages, same-origin JSON API, and console commands
    |-- storage/              Logs, cache, sessions, and uploaded files
    |-- tests/                Laravel feature and unit tests
    |-- artisan               Laravel command-line entry point
    |-- composer.json         PHP dependencies and Composer scripts
    |-- package.json          Frontend dependencies and Vite scripts
    `-- vite.config.js        Frontend build configuration
```

`backend/vendor/` and `backend/node_modules/` are installed dependencies. `backend/public/build/` is generated output. Edit source files under `app/` or `resources/`, then rebuild; do not hand-edit generated files.

## Where to make changes

| If you want to change... | Start here |
| --- | --- |
| A screen, navigation item, or frontend interaction | `backend/resources/js/app.jsx` |
| Colors, layout, responsive rules, or component styles | `backend/resources/css/app.css` |
| Product, category, or other record behavior | Matching model in `backend/app/Models/`, API controller in `backend/app/Http/Controllers/Api/`, then `backend/routes/web.php` |
| Checkout or sale rules | `backend/app/Http/Controllers/Api/SaleController.php`; KHQR provider behavior is in `backend/app/Services/Payments/KhqrPaymentService.php` and payment state endpoints are in `backend/app/Http/Controllers/Api/PaymentController.php` |
| User sign-in and access rules | `backend/app/Http/Controllers/Api/AuthController.php`, `backend/app/Http/Middleware/EnsureRole.php`, and matching route middleware in `backend/routes/web.php` |
| Store defaults, currency, tax, or payment configuration | `backend/config/minimart.php`, `backend/config/bakong.php`, and local `backend/.env` |
| Safe role or sample product seeding | `backend/database/seeders/` and `backend/database/seeders/DatabaseSeeder.php` |
| A console-only maintenance command | `backend/routes/console.php` |
| A Blade page or Vite entry point | `backend/resources/views/app.blade.php`, `backend/resources/js/app.jsx`, and `backend/vite.config.js` |
| Backend behavior verification | `backend/tests/Feature/` (POS API cases are in `PosApiTest.php`) |

## How the application fits together

```text
Browser
  `-- Laravel serves resources/views/app.blade.php
       `-- Vite loads resources/js/app.jsx and resources/css/app.css
            `-- React Router renders the selected screen
                 `-- Axios sends same-origin requests to /api/*
                      `-- routes/web.php applies session auth and role checks
                           `-- API controller -> Eloquent model / payment service -> existing database
```

The JSON API is defined in `routes/web.php` so it uses Laravel's web session and CSRF behavior. There is no separate `routes/api.php` in this project. Vite currently builds `resources/js/app.jsx` and `resources/css/app.css`; `app.jsx` imports `resources/js/bootstrap.js` to set up Axios defaults. `resources/js/app.js` only imports that bootstrap helper and is not listed as a Vite entry.

## Current frontend organization

The frontend is one React application in `resources/js/app.jsx`. It currently contains the app/session setup, shared shell and navigation, login, shared UI helpers, and the Dashboard, POS, catalog/resource, purchase, inventory, sales, payments, reports, settings, and profile screens. `resources/css/app.css` contains the shared design system and page-specific styles. `resources/images/` holds local image assets.

This keeps the current app easy to run, but means those two source files are large. When the UI is next reorganized, a low-risk target is to split by responsibility while preserving behavior and import order:

```text
resources/js/
|-- app.jsx                 App bootstrap and route composition
|-- api/                    Shared Axios client and API helpers
|-- components/             Reusable controls, dialogs, and navigation
|-- layouts/                Authenticated application shell
`-- pages/                  One module per route/screen
resources/css/
|-- app.css                 Global tokens and base styles
`-- pages/                  Screen-specific styles
```

Treat this as a future refactoring map, not as a requirement to move files before a feature change. The existing checkout and authentication flows share state and helpers, so move one area at a time and keep the API contracts unchanged.

## Safe development workflow

1. Read the root [README](../README.md) before configuring or connecting a database.
2. Make feature-specific edits in the source file listed above; keep `.env` local.
3. Build frontend assets from `backend/` with `npm run build`.
4. Run backend tests from `backend/` with `C:\xampp\php\php.exe artisan test`. The feature tests create an isolated SQLite schema.
5. Do not run general migrations against the existing `minimart_pos` database. The root README explains why and documents the purpose-specific KHQR schema command.

## Database ownership and secrets

The deployed/current database is the existing `minimart_pos` schema, with custom table keys. The Laravel starter migrations in `backend/database/migrations/` are not a complete description of that existing schema. Do not reset, drop, or recreate the database to set up the application. Use `.env.example` only as a list of configuration names; put real credentials in the ignored `backend/.env` file and keep them out of commits, screenshots, and documentation.
