<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Category;
use App\Models\Customer;
use App\Models\Product;
use App\Models\Purchase;
use App\Models\Sale;
use App\Models\Supplier;
use App\Models\User;
use Illuminate\Support\Carbon;
use Illuminate\Support\Facades\DB;

class DashboardController extends Controller
{
    public function __invoke()
    {
        $today = now()->startOfDay();
        $month = now()->startOfMonth();
        $sales = Sale::where('status', 'completed');
        $dailySales = (clone $sales)->whereBetween('sale_date', [$today, now()]);
        $usdTotal = "SUM(CASE WHEN currency = 'KHR' THEN total_amount / NULLIF(exchange_rate, 0) ELSE total_amount END)";

        $weekStart = now()->subDays(6)->startOfDay();
        $weekRows = (clone $sales)->where('sale_date', '>=', $weekStart)
            ->selectRaw("DATE(sale_date) as day, {$usdTotal} as revenue, COUNT(*) as transactions")
            ->groupBy('day')->get()->keyBy('day');
        $salesChart = collect(range(0, 6))->map(function ($offset) use ($weekStart, $weekRows) {
            $day = $weekStart->copy()->addDays($offset);
            $row = $weekRows->get($day->toDateString());
            return ['date' => $day->toDateString(), 'label' => $day->format('D'), 'revenue' => (float) ($row->revenue ?? 0), 'transactions' => (int) ($row->transactions ?? 0)];
        });

        $yearStart = now()->startOfYear();
        $monthRows = (clone $sales)->where('sale_date', '>=', $yearStart)
            ->get(['sale_date', 'total_amount', 'currency', 'exchange_rate'])
            ->groupBy(fn ($sale) => Carbon::parse($sale->sale_date)->month)
            ->map(fn ($rows) => (object) ['revenue' => $rows->sum(fn ($sale) => $sale->currency === 'KHR' ? (float) $sale->total_amount / max((float) $sale->exchange_rate, 1) : (float) $sale->total_amount)]);
        $revenueChart = collect(range(1, 12))->map(function ($number) use ($monthRows) {
            $month = Carbon::create(now()->year, $number, 1);
            return ['month' => $number, 'label' => $month->format('M'), 'revenue' => (float) ($monthRows->get($number)->revenue ?? 0)];
        });

        $topProducts = DB::table('sale_items')->join('sales', 'sales.sale_id', '=', 'sale_items.sale_id')
            ->join('products', 'products.product_id', '=', 'sale_items.product_id')
            ->where('sales.status', 'completed')->where('sales.sale_date', '>=', $month)
            ->groupBy('products.product_id', 'products.product_name', 'products.unit')
            ->orderByDesc(DB::raw('SUM(sale_items.quantity)'))
            ->limit(5)->get([
                'products.product_id', 'products.product_name', 'products.unit',
                DB::raw('SUM(sale_items.quantity) as quantity_sold'),
                DB::raw("SUM(CASE WHEN sales.currency = 'KHR' THEN sale_items.subtotal / NULLIF(sales.exchange_rate, 0) ELSE sale_items.subtotal END) as revenue"),
            ]);

        $lowStockCount = Product::where('status', 'active')
            ->whereColumn('stock_quantity', '<=', 'minimum_stock')
            ->where('stock_quantity', '>', 0)->count();
        $lowStock = Product::with('category:category_id,category_name')
            ->where('status', 'active')
            ->whereColumn('stock_quantity', '<=', 'minimum_stock')
            ->orderByRaw('CASE WHEN stock_quantity <= 0 THEN 0 ELSE 1 END')
            ->orderBy('stock_quantity')->limit(8)->get();
        $outOfStock = Product::where('status', 'active')->where('stock_quantity', '<=', 0)->count();

        return response()->json([
            'stats' => [
                'sales_today' => (float) $dailySales->sum(DB::raw("CASE WHEN currency = 'KHR' THEN total_amount / NULLIF(exchange_rate, 0) ELSE total_amount END")),
                'transactions_today' => (int) (clone $dailySales)->count(),
                'sales_month' => (float) (clone $sales)->where('sale_date', '>=', $month)->sum(DB::raw("CASE WHEN currency = 'KHR' THEN total_amount / NULLIF(exchange_rate, 0) ELSE total_amount END")),
                'completed_sales_month' => (int) (clone $sales)->where('sale_date', '>=', $month)->count(),
                'products' => Product::count(),
                'categories' => Category::count(),
                'customers' => Customer::count(),
                'suppliers' => Supplier::count(),
                'employees' => User::count(),
                'inventory_value' => (float) Product::selectRaw('COALESCE(SUM(cost_price * stock_quantity), 0) as value')->value('value'),
                'low_stock' => $lowStockCount,
                'out_of_stock' => $outOfStock,
            ],
            'sales_chart' => $salesChart,
            'revenue_chart' => $revenueChart,
            'best_sellers' => $topProducts,
            'low_stock_products' => $lowStock,
            'recent_sales' => Sale::with(['customer:customer_id,customer_name', 'user:user_id,full_name'])->latest('sale_date')->limit(7)->get(),
            'recent_purchases' => Purchase::with(['supplier:supplier_id,supplier_name', 'user:user_id,full_name'])->latest('purchase_date')->limit(5)->get(),
        ]);
    }
}
