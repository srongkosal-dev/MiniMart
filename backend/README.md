# MiniMart POS application

This folder contains the Laravel 12 application, same-origin JSON API, and React/Vite frontend.

For the full setup guide, database safety rules, API access table, and feature list, start with the [project README](../README.md). For a file-by-file map and development workflow, see [Project structure](../docs/PROJECT_STRUCTURE.md).

For all live MiniMart tables, columns, keys, and relationships, see the [database ER diagram](../docs/ER_DIAGRAM.md).

## Main folders

| Path | Purpose |
| --- | --- |
| `app/Models/` | Eloquent models mapped to the existing MiniMart tables |
| `app/Http/Controllers/Api/` | JSON API endpoints and business workflows |
| `app/Http/Middleware/` | Authentication and role checks |
| `app/Services/Payments/` | Payment-provider logic, including KHQR |
| `routes/web.php` | Web entry points and same-origin `/api/*` routes |
| `routes/console.php` | Artisan commands, including safe MiniMart maintenance commands |
| `resources/js/` | React app, routes, state, and Axios bootstrap |
| `resources/css/` | Shared and page-specific styles |
| `resources/views/` | Blade shell that mounts React and loads Vite assets |
| `database/seeders/` | Role and optional sample product seeders |
| `tests/Feature/` | API and checkout behavior tests using isolated test schemas |
| `config/` | Store, database, session, and payment-provider settings |

## Common commands

Run these from `D:\MiniMart\backend` in PowerShell:

```powershell
# Install PHP packages
composer install

# Install frontend packages and compile production assets
npm install
npm run build

# Start the Laravel development server
C:\xampp\php\php.exe artisan serve

# Run backend tests (uses an isolated SQLite test schema)
C:\xampp\php\php.exe artisan test

# Create an administrator with a hidden password prompt
C:\xampp\php\php.exe artisan minimart:create-admin
```

Keep database credentials and provider tokens in the ignored `.env` file. Do not run general `php artisan migrate` against the existing `minimart_pos` database; the root README explains the existing schema and the safe, purpose-specific schema command.
