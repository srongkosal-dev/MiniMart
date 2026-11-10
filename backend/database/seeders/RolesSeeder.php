<?php

namespace Database\Seeders;

use App\Models\Role;
use Illuminate\Database\Seeder;

class RolesSeeder extends Seeder
{
    public function run(): void
    {
        foreach ([
            ['role_name' => 'Admin', 'description' => 'Full system access and employee administration.'],
            ['role_name' => 'Manager', 'description' => 'Store operations, inventory, purchasing, and reports.'],
            ['role_name' => 'Cashier', 'description' => 'Point of sale and permitted sales history.'],
        ] as $role) {
            Role::firstOrCreate(['role_name' => $role['role_name']], ['description' => $role['description']]);
        }
    }
}
