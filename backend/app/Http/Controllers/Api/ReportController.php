<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Payment;
use App\Models\Product;
use App\Models\Purchase;
use App\Models\Sale;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;

class ReportController extends Controller
{
    public function __invoke(Request $request)
    {
        $request->validate([
            'from' => ['nullable', 'date'],
            'to' => ['nullable', 'date', 'after_or_equal:from'],
            'type' => ['nullable', 'in:sales,products,payments,purchases,cashiers,inventory'],
        ]);
        $type = $request->query('type', 'sales');
        $from = $request->query('from', now()->startOfMonth()->toDateString());
        $to = $request->query('to', now()->toDateString());

        if ($type === 'inventory') {
            return response()->json(['data' => Product::with('category:category_id,category_name')->orderBy('product_name')->get(), 'summary' => [
                'products' => Product::count(),
                'units' => (float) Product::sum('stock_quantity'),
                'cost_value' => (float) Product::selectRaw('COALESCE(SUM(cost_price * stock_quantity), 0) as total')->value('total'),
                'retail_value' => (float) Product::selectRaw('COALESCE(SUM(selling_price * stock_quantity), 0) as total')->value('total'),
            ]]);
        }

        if ($type === 'products') {
            $data = DB::table('sale_items')->join('sales', 'sales.sale_id', '=', 'sale_items.sale_id')
                ->join('products', 'products.product_id', '=', 'sale_items.product_id')
                ->where('sales.status', 'completed')->whereBetween('sales.sale_date', [$from.' 00:00:00', $to.' 23:59:59'])
                ->groupBy('products.product_id', 'products.product_name', 'products.barcode', 'products.unit')
                ->orderByDesc(DB::raw('SUM(sale_items.quantity)'))
                ->get(['products.product_id', 'products.product_name', 'products.barcode', 'products.unit', DB::raw('SUM(sale_items.quantity) as quantity_sold'), DB::raw("SUM(CASE WHEN sales.currency = 'KHR' THEN sale_items.subtotal / NULLIF(sales.exchange_rate, 0) ELSE sale_items.subtotal END) as revenue")]);
            return response()->json(['data' => $data, 'from' => $from, 'to' => $to]);
        }

        if ($type === 'payments') {
            $data = Payment::with('sale:sale_id,invoice_number,sale_date')
                ->whereBetween('payment_date', [$from.' 00:00:00', $to.' 23:59:59'])
                ->orderByDesc('payment_date')->paginate(min(100, max(1, (int) $request->query('per_page', 50))));
            return response()->json(['data' => $data, 'from' => $from, 'to' => $to]);
        }

        if ($type === 'purchases') {
            $data = Purchase::with(['supplier:supplier_id,supplier_name', 'user:user_id,full_name'])
                ->whereBetween('purchase_date', [$from.' 00:00:00', $to.' 23:59:59'])
                ->orderByDesc('purchase_date')->paginate(min(100, max(1, (int) $request->query('per_page', 50))));
            return response()->json(['data' => $data, 'from' => $from, 'to' => $to]);
        }

        if ($type === 'cashiers') {
            $data = Sale::join('users', 'users.user_id', '=', 'sales.user_id')
                ->where('sales.status', 'completed')->whereBetween('sales.sale_date', [$from.' 00:00:00', $to.' 23:59:59'])
                ->groupBy('users.user_id', 'users.full_name')
                ->orderByDesc(DB::raw("SUM(CASE WHEN sales.currency = 'KHR' THEN sales.total_amount / NULLIF(sales.exchange_rate, 0) ELSE sales.total_amount END)"))
                ->get(['users.user_id', 'users.full_name', DB::raw('COUNT(*) as transactions'), DB::raw("SUM(CASE WHEN sales.currency = 'KHR' THEN sales.total_amount / NULLIF(sales.exchange_rate, 0) ELSE sales.total_amount END) as revenue")]);
            return response()->json(['data' => $data, 'from' => $from, 'to' => $to]);
        }

        $query = Sale::with(['customer:customer_id,customer_name', 'user:user_id,full_name', 'payments'])
            ->where('status', 'completed')->whereBetween('sale_date', [$from.' 00:00:00', $to.' 23:59:59'])
            ->orderByDesc('sale_date');
        $summary = (clone $query)->reorder()->selectRaw("COUNT(*) as transactions, COALESCE(SUM(CASE WHEN currency = 'KHR' THEN total_amount / NULLIF(exchange_rate, 0) ELSE total_amount END),0) as total, COALESCE(SUM(CASE WHEN currency = 'KHR' THEN discount / NULLIF(exchange_rate, 0) ELSE discount END),0) as discount")->first();
        $summary->by_currency = (clone $query)->reorder()->selectRaw('currency, SUM(total_amount) as total')->groupBy('currency')->get();
        return response()->json(['data' => $query->paginate(min(100, max(1, (int) $request->query('per_page', 50)))), 'summary' => $summary, 'from' => $from, 'to' => $to]);
    }
}
