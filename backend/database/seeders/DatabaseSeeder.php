<?php

namespace Database\Seeders;

use Illuminate\Database\Seeder;

class DatabaseSeeder extends Seeder
{
    public function run(): void
    {
        $this->call([
            RolesSeeder::class,
            BeverageProductsSeeder::class,
            FruitsAndVegetablesProductsSeeder::class,
            HouseholdProductsSeeder::class,
            PersonalCareProductsSeeder::class,
            SnacksAndSweetsProductsSeeder::class,
        ]);
    }
}
