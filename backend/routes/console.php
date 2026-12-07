<?php

use Illuminate\Foundation\Inspiring;
use App\Models\Role;
use App\Models\User;
use Illuminate\Support\Facades\Artisan;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

Artisan::command('inspire', function () {
    $this->comment(Inspiring::quote());
})->purpose('Display an inspiring quote');
Artisan::command('minimart:create-admin', function () {
    $role = Role::firstOrCreate(['role_name' => 'Admin'], ['description' => 'Full system access and employee administration.']);
    $fullName = $this->ask('Administrator full name');
    $username = $this->ask('Administrator username');
    $email = $this->ask('Administrator email (leave blank to skip)');

    if (User::where('username', $username)->exists()) {
        $this->error('That username is already in use.');
        return \Symfony\Component\Console\Command\Command::FAILURE;
    }

    $password = $this->secret('Choose a password (at least 8 characters)');
    if (strlen((string) $password) < 8 || $password !== $this->secret('Confirm password')) {
        $this->error('Passwords did not match or were shorter than 8 characters. No account was created.');
        return \Symfony\Component\Console\Command\Command::FAILURE;
    }

    User::create([
        'role_id' => $role->role_id,
        'full_name' => $fullName,
        'username' => $username,
        'email' => $email ?: null,
        'password' => $password,
        'status' => 'active',
    ]);

    $this->info('Administrator account created.');
    return \Symfony\Component\Console\Command\Command::SUCCESS;
})->purpose('Create the first MiniMart administrator without storing a plaintext password.');

Artisan::command('minimart:reset-password {username=admin}', function (string $username) {
    $user = User::where('username', $username)->first();
    if (! $user) {
        $this->error("No account with the username \"{$username}\" was found.");
        $this->line('Usernames: '.User::orderBy('user_id')->pluck('username')->implode(', '));
        return \Symfony\Component\Console\Command\Command::FAILURE;
    }

    $this->info("Resetting the password for {$user->full_name} (username: {$user->username}).");
    $password = $this->secret('New password (at least 8 characters)');
    if (strlen((string) $password) < 8 || $password !== $this->secret('Confirm new password')) {
        $this->error('Passwords did not match or were shorter than 8 characters. The password was not changed.');
        return \Symfony\Component\Console\Command\Command::FAILURE;
    }

    $user->password = $password; // hashed by the User model's cast
    $user->status = 'active';
    $user->save();

    $this->info("Password changed. Sign in with the username \"{$user->username}\" and your new password.");
    return \Symfony\Component\Console\Command\Command::SUCCESS;
})->purpose('Choose a new password for an existing account (stored hashed).');

Artisan::command('minimart:ensure-khqr-schema', function () {
    if (! Schema::hasTable('payments')) {
        $this->error('The existing payments table was not found. No database changes were made.');
        return \Symfony\Component\Console\Command\Command::FAILURE;
    }

    $definitions = [
        'qr_payload' => fn (Blueprint $table) => $table->text('qr_payload')->nullable(),
        'provider_reference' => fn (Blueprint $table) => $table->string('provider_reference', 100)->nullable()->unique(),
        'expires_at' => fn (Blueprint $table) => $table->dateTime('expires_at')->nullable(),
        'paid_at' => fn (Blueprint $table) => $table->dateTime('paid_at')->nullable(),
    ];
    $missing = array_filter($definitions, fn ($definition, $column) => ! Schema::hasColumn('payments', $column), ARRAY_FILTER_USE_BOTH);

    if ($missing === []) {
        $this->info('KHQR payment columns are already present; no database changes were made.');
        return \Symfony\Component\Console\Command\Command::SUCCESS;
    }

    Schema::table('payments', function (Blueprint $table) use ($missing): void {
        foreach ($missing as $addColumn) {
            $addColumn($table);
        }
    });

    $this->info('Added the missing KHQR fields to the existing payments table: '.implode(', ', array_keys($missing)).'.');
    return \Symfony\Component\Console\Command\Command::SUCCESS;
})->purpose('Safely add only the missing KHQR columns to the existing payments table.');
