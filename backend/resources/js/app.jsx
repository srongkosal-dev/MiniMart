import React, { useCallback, useContext, useEffect, useRef, useState } from "react";
import { createRoot } from "react-dom/client";
import {
    BrowserRouter,
    Link,
    Navigate,
    Route,
    Routes,
    useLocation,
    useNavigate,
} from "react-router-dom";
import axios from "axios";
import QRCode from "qrcode";
import "./bootstrap";
import cocaColaCan from "../images/coca-cola-can.png";

const LanguageContext = React.createContext({
    language: "en",
    setLanguage: () => {},
    t: (message) => message,
});
const khmerMessages = {
    "KHQR - Scan to pay": "KHQR - ស្កេនដើម្បីទូទាត់",
    "KHQR Payment": "ការទូទាត់ KHQR",
    "Scan the QR code to complete your payment.": "ស្កេន QR code ដើម្បីបញ្ចប់ការទូទាត់។",
    "Waiting for payment": "កំពុងរង់ចាំការទូទាត់",
    "Verifying payment": "កំពុងផ្ទៀងផ្ទាត់ការទូទាត់",
    "Payment successful": "ការទូទាត់ជោគជ័យ",
    "Payment expired": "ការទូទាត់ផុតកំណត់",
    "Payment failed": "ការទូទាត់បរាជ័យ",
    "Check payment": "ពិនិត្យការទូទាត់",
    "Cancel payment": "បោះបង់ការទូទាត់",
    "Retry payment": "ព្យាយាមទូទាត់ម្តងទៀត",
    "Payment received, but stock changed while waiting. Ask a manager to review this sale.": "បានទទួលការទូទាត់ ប៉ុន្តែស្តុកបានផ្លាស់ប្តូរពេលកំពុងរង់ចាំ។ សូមស្នើអ្នកគ្រប់គ្រងពិនិត្យការលក់នេះ។",
    Workspace: "ផ្ទៃការងារ",
    Overview: "ទិដ្ឋភាពទូទៅ",
    "Point of sale": "ចំណុចលក់",
    Catalog: "បញ្ជីទំនិញ",
    Products: "ផលិតផល",
    Categories: "ប្រភេទ",
    Operations: "ប្រតិបត្តិការ",
    Suppliers: "អ្នកផ្គត់ផ្គង់",
    Purchases: "ការទិញ",
    Inventory: "សារពើភ័ណ្ឌ",
    Customers: "អតិថិជន",
    Insights: "ស្ថិតិ និងរបាយការណ៍",
    "Sales history": "ប្រវត្តិការលក់",
    Payments: "ការទូទាត់",
    Reports: "របាយការណ៍",
    Administration: "ការគ្រប់គ្រង",
    Employees: "បុគ្គលិក",
    "Store settings": "ការកំណត់ហាង",
    "STORE OPERATIONS": "ប្រតិបត្តិការហាង",
    "STORE OVERVIEW": "សង្ខេបហាង",
    CATALOG: "បញ្ជីទំនិញ",
    OPERATIONS: "ប្រតិបត្តិការ",
    RELATIONSHIPS: "ទំនាក់ទំនង",
    INSIGHTS: "ស្ថិតិ និងរបាយការណ៍",
    ADMINISTRATION: "ការគ្រប់គ្រង",
    ACCOUNT: "គណនី",
    "Store is open": "ហាងកំពុងបើក",
    "● Live": "● កំពុងដំណើរការ",
    "Need a hand?": "ត្រូវការជំនួយមែនទេ?",
    "MiniMart POS · Retail operations": "MiniMart POS · ប្រតិបត្តិការលក់រាយ",
    "Sign out": "ចាកចេញ",
    "Cashier:": "អ្នកគិតលុយ៖",
    Language: "ភាសា",
    "Choose language": "ជ្រើសរើសភាសា",
    "Loading…": "កំពុងផ្ទុក…",
    "Loading MiniMart…": "កំពុងផ្ទុក MiniMart…",
    "Page not found": "រកមិនឃើញទំព័រទេ",
    "Choose a page from the store menu.": "សូមជ្រើសរើសទំព័រពីម៉ឺនុយហាង។",
    "WELCOME BACK": "សូមស្វាគមន៍ត្រឡប់មកវិញ",
    "Sign in to your store": "ចូលគណនីហាងរបស់អ្នក",
    "Enter your account details to continue.":
        "បញ្ចូលព័ត៌មានគណនីរបស់អ្នកដើម្បីបន្ត។",
    Username: "ឈ្មោះអ្នកប្រើ",
    Password: "ពាក្យសម្ងាត់",
    "Sign in": "ចូលគណនី",
    "Signing in…": "កំពុងចូលគណនី…",
    "Secure store access · MiniMart POS":
        "ការចូលប្រើហាងដោយសុវត្ថិភាព · MiniMart POS",
    "MADE FOR EVERYDAY RETAIL": "បង្កើតសម្រាប់ហាងលក់រាយប្រចាំថ្ងៃ",
    "POINT OF SALE": "ចំណុចលក់",
    "Everything your store needs,": "អ្វីៗគ្រប់យ៉ាងដែលហាងអ្នកត្រូវការ",
    "all in one place.": "ស្ថិតនៅក្នុងកន្លែងតែមួយ។",
    "Fast checkout, clear inventory, and a better view of your":
        "ទូទាត់រហ័ស ស្តុកច្បាស់លាស់ និងមើលឃើញអាជីវកម្មរបស់អ្នកកាន់តែប្រសើរ",
    "Fast checkout, clear inventory, and a better view of your business.":
        "ទូទាត់រហ័ស ស្តុកច្បាស់លាស់ និងមើលឃើញអាជីវកម្មរបស់អ្នកកាន់តែប្រសើរ។",
    business: "អាជីវកម្ម",
    "MiniMart · Today's sales": "MiniMart · ការលក់ថ្ងៃនេះ",
    "Revenue snapshot": "សង្ខេបប្រាក់ចំណូល",
    "Good day": "សួស្តី",
    "Your live store snapshot.": "សង្ខេបស្ថានភាពហាងបច្ចុប្បន្ន។",
    "A live snapshot of how your store is doing.":
        "ទិដ្ឋភាពបច្ចុប្បន្ននៃដំណើរការហាងរបស់អ្នក។",
    "Open point of sale →": "បើកទំព័រលក់ →",
    "Sales today": "ការលក់ថ្ងៃនេះ",
    "Sales this month": "ការលក់ខែនេះ",
    "Inventory value": "តម្លៃសារពើភ័ណ្ឌ",
    "At cost price": "តាមតម្លៃដើម",
    "Completed sales": "ការលក់ដែលបានបញ្ចប់",
    transactions: "ប្រតិបត្តិការ",
    "low ·": "ស្តុកទាប ·",
    out: "អស់ស្តុក",
    Revenue: "ប្រាក់ចំណូល",
    "Monthly sales this year": "ការលក់ប្រចាំខែក្នុងឆ្នាំនេះ",
    "Daily sales": "ការលក់ប្រចាំថ្ងៃ",
    "Last seven days · USD": "ប្រាំពីរថ្ងៃចុងក្រោយ · USD",
    Jan: "មករា",
    Feb: "កុម្ភៈ",
    Mar: "មីនា",
    Apr: "មេសា",
    May: "ឧសភា",
    Jun: "មិថុនា",
    Jul: "កក្កដា",
    Aug: "សីហា",
    Sep: "កញ្ញា",
    Oct: "តុលា",
    Nov: "វិច្ឆិកា",
    Dec: "ធ្នូ",
    Mon: "ច័ន្ទ",
    Tue: "អង្គារ",
    Wed: "ពុធ",
    Thu: "ព្រហស្បតិ៍",
    Fri: "សុក្រ",
    Sat: "សៅរ៍",
    Sun: "អាទិត្យ",
    "View sales →": "មើលការលក់ →",
    "Recent transactions": "ប្រតិបត្តិការថ្មីៗ",
    "Latest sales": "ការលក់ចុងក្រោយ",
    "See all →": "មើលទាំងអស់ →",
    "Walk-in customer": "អតិថិជនមិនបានចុះឈ្មោះ",
    "Stock to watch": "ស្តុកដែលត្រូវតាមដាន",
    "At or below minimum stock": "ស្តុកនៅកម្រិតអប្បបរមា ឬទាបជាងនេះ",
    "Inventory →": "សារពើភ័ណ្ឌ →",
    "No sales yet": "មិនទាន់មានការលក់ទេ",
    "Your first transaction will appear here.":
        "ប្រតិបត្តិការដំបូងរបស់អ្នកនឹងបង្ហាញនៅទីនេះ។",
    "No low stock products.": "មិនមានផលិតផលស្តុកទាបទេ។",
    "Stock looks good": "ស្តុកស្ថិតក្នុងស្ថានភាពល្អ",
    "In stock": "មានស្តុក",
    "Low stock": "ស្តុកទាប",
    "Out of stock": "អស់ស្តុក",
    "New sale": "ការលក់ថ្មី",
    "Scan a barcode or search for a product to add to the sale.":
        "ស្កេនបាកូដ ឬស្វែងរកផលិតផលដើម្បីបន្ថែមទៅការលក់។",
    "Register ready": "ម៉ាស៊ីនគិតលុយរួចរាល់",
    "Search product or scan barcode…": "ស្វែងរកផលិតផល ឬស្កេនបាកូដ…",
    "Search product name or barcode": "ស្វែងរកឈ្មោះផលិតផល ឬបាកូដ",
    "Page ": "ទំព័រ ",
    " of ": " នៃ ",
    "Discount (": "បញ្ចុះតម្លៃ (",
    "Amount (": "ចំនួនទឹកប្រាក់ (",
    Page: "ទំព័រ",
    of: "នៃ",
    "All items": "ទំនិញទាំងអស់",
    available: "មានស្តុក",
    Stock: "ស្តុក",
    "Current sale": "ការលក់បច្ចុប្បន្ន",
    item: "មុខទំនិញ",
    items: "មុខទំនិញ",
    Clear: "សម្អាត",
    Customer: "អតិថិជន",
    "Your cart is empty": "កន្ត្រកទំនិញទទេ",
    "Choose a product to start a sale.": "ជ្រើសរើសផលិតផលដើម្បីចាប់ផ្តើមការលក់។",
    Currency: "រូបិយប័ណ្ណ",
    "USD · US Dollar": "USD · ដុល្លារអាមេរិក",
    "KHR · Cambodian Riel": "KHR · រៀលកម្ពុជា",
    "KHR per USD": "រៀលក្នុងមួយដុល្លារ",
    Discount: "បញ្ចុះតម្លៃ",
    "Payment method": "វិធីសាស្ត្រទូទាត់",
    "Payment methods": "វិធីសាស្ត្រទូទាត់",
    "+ Add payment": "+ បន្ថែមការទូទាត់",
    "Add payment": "បន្ថែមការទូទាត់",
    Method: "វិធីសាស្ត្រ",
    Amount: "ចំនួនទឹកប្រាក់",
    Cash: "សាច់ប្រាក់",
    CASH: "សាច់ប្រាក់",
    "Bank transfer": "ផ្ទេរតាមធនាគារ",
    "BANK TRANSFER": "ផ្ទេរតាមធនាគារ",
    Other: "ផ្សេងៗ",
    OTHER: "ផ្សេងៗ",
    Remove: "លុបចេញ",
    "Received so far": "បានទទួលរួចហើយ",
    "Balance due": "នៅខ្វះត្រូវបង់",
    "Change due": "ប្រាក់អាប់ត្រូវសង",
    Subtotal: "សរុបរង",
    Tax: "ពន្ធ",
    "Total due": "សរុបត្រូវបង់",
    Total: "សរុប",
    "Payments must cover the total. Any change must be returned from the final cash row.":
        "ចំនួនទូទាត់ត្រូវគ្រប់នឹងប្រាក់សរុប។ ប្រាក់អាប់ត្រូវសងពីការទូទាត់ជាសាច់ប្រាក់ចុងក្រោយ។",
    "Stock and totals are confirmed securely at checkout":
        "ស្តុក និងប្រាក់សរុបត្រូវបានផ្ទៀងផ្ទាត់ដោយសុវត្ថិភាពពេលទូទាត់",
    Charge: "ទូទាត់",
    "Processing…": "កំពុងដំណើរការ…",
    "No products found": "រកមិនឃើញផលិតផលទេ",
    "Try another name or category.": "សាកល្បងឈ្មោះ ឬប្រភេទផ្សេង។",
    "No product matches that barcode.": "គ្មានផលិតផលត្រូវនឹងបាកូដនេះទេ។",
    "Sale completed": "ការលក់បានបញ្ចប់",
    "Sale completed successfully.": "ការលក់បានបញ្ចប់ដោយជោគជ័យ។",
    "Print receipt": "បោះពុម្ពបង្កាន់ដៃ",
    Done: "រួចរាល់",
    "Receipt language": "ភាសាបង្កាន់ដៃ",
    English: "អង់គ្លេស",
    Khmer: "ខ្មែរ",
    Invoice: "វិក្កយបត្រ",
    Cashier: "អ្នកគិតលុយ",
    "Walk-in": "អតិថិជនមិនបានចុះឈ្មោះ",
    "Cash received": "ប្រាក់ទទួលបាន",
    Change: "ប្រាក់អាប់",
    "Thank you for shopping with us!": "សូមអរគុណដែលបានមកទិញទំនិញ!",
    "Receive stock from suppliers and update inventory.":
        "ទទួលស្តុកពីអ្នកផ្គត់ផ្គង់ និងធ្វើបច្ចុប្បន្នភាពសារពើភ័ណ្ឌ។",
    "＋ New purchase": "＋ កត់ត្រាការទិញថ្មី",
    "Receive purchase": "ទទួលការទិញ",
    "Purchases, sales, and adjustments": "ការទិញ ការលក់ និងការកែតម្រូវ",
    "Recorded by": "កត់ត្រាដោយ",
    "Product…": "ផលិតផល…",
    Purchase: "ការទិញ",
    Supplier: "អ្នកផ្គត់ផ្គង់",
    Date: "កាលបរិច្ឆេទ",
    Items: "មុខទំនិញ",
    Status: "ស្ថានភាព",
    "No purchases yet": "មិនទាន់មានការទិញទេ",
    "Create a purchase to receive stock.": "បង្កើតការទិញដើម្បីទទួលស្តុក។",
    "Receive a purchase": "កត់ត្រាការទិញទំនិញ",
    "Choose supplier…": "ជ្រើសរើសអ្នកផ្គត់ផ្គង់…",
    "Unit cost": "ថ្លៃដើមក្នុងមួយឯកតា",
    "Purchase total": "សរុបការទិញ",
    "＋ Add item": "＋ បន្ថែមមុខទំនិញ",
    "Purchase received and stock updated.":
        "បានទទួលការទិញ និងធ្វើបច្ចុប្បន្នភាពស្តុក។",
    "No inventory records": "មិនមានកំណត់ត្រាសារពើភ័ណ្ឌទេ",
    "No stock movements": "មិនមានចលនាស្តុកទេ",
    "Review current levels and track stock movements.":
        "ពិនិត្យកម្រិតស្តុកបច្ចុប្បន្ន និងតាមដានចលនាស្តុក។",
    "＋ Adjust stock": "＋ កែតម្រូវស្តុក",
    Product: "ផលិតផល",
    Category: "ប្រភេទ",
    "On hand": "មានក្នុងស្តុក",
    Minimum: "អប្បបរមា",
    "Value at cost": "តម្លៃដើមសរុប",
    Level: "កម្រិត",
    "Recent stock movements": "ចលនាស្តុកថ្មីៗ",
    Movement: "ចលនា",
    Quantity: "បរិមាណ",
    User: "អ្នកប្រើ",
    Note: "កំណត់ចំណាំ",
    "Adjust stock": "កែតម្រូវស្តុក",
    "Choose product…": "ជ្រើសរើសផលិតផល…",
    Direction: "ទិសដៅ",
    "Stock in": "បញ្ចូលស្តុក",
    "Stock out": "ដកស្តុក",
    "stock in": "បញ្ចូលស្តុក",
    "stock out": "ដកស្តុក",
    Reason: "មូលហេតុ",
    "Save adjustment": "រក្សាទុកការកែតម្រូវ",
    "Stock adjustment recorded.": "បានកត់ត្រាការកែតម្រូវស្តុក។",
    "Search invoices and review completed transactions.":
        "ស្វែងរកវិក្កយបត្រ និងពិនិត្យប្រតិបត្តិការដែលបានបញ្ចប់។",
    "＋ New sale": "＋ ការលក់ថ្មី",
    "Invoice or customer": "វិក្កយបត្រ ឬអតិថិជន",
    "No sales found": "រកមិនឃើញការលក់ទេ",
    "Completed transactions will appear here.":
        "ប្រតិបត្តិការដែលបានបញ្ចប់នឹងបង្ហាញនៅទីនេះ។",
    "View receipt": "មើលបង្កាន់ដៃ",
    "Void sale": "លុបចោលការលក់",
    "Sale voided and inventory restored.":
        "បានលុបចោលការលក់ និងស្តារស្តុកឡើងវិញ។",
    "Review tender records and manually confirm KHQR references.":
        "ពិនិត្យកំណត់ត្រាទូទាត់ និងបញ្ជាក់លេខយោង KHQR ដោយដៃ។",
    All: "ទាំងអស់",
    Pending: "កំពុងរង់ចាំ",
    pending: "កំពុងរង់ចាំ",
    Completed: "បានបញ្ចប់",
    completed: "បានបញ្ចប់",
    voided: "បានលុបចោល",
    Reference: "លេខយោង",
    "KHQR is not automatically verified":
        "ប្រព័ន្ធមិនផ្ទៀងផ្ទាត់ KHQR ដោយស្វ័យប្រវត្តិទេ",
    Confirm: "បញ្ជាក់",
    "Payment confirmed.": "បានបញ្ជាក់ការទូទាត់។",
    "No payment records": "មិនមានកំណត់ត្រាការទូទាត់ទេ",
    "Enter the verified KHQR transaction reference:":
        "បញ្ចូលលេខយោងប្រតិបត្តិការ KHQR ដែលបានផ្ទៀងផ្ទាត់៖",
    "Explore store sales, payments, purchases, and inventory.":
        "មើលការលក់ ការទូទាត់ ការទិញ និងសារពើភ័ណ្ឌរបស់ហាង។",
    "Export CSV ↓": "នាំចេញ CSV ↓",
    Report: "របាយការណ៍",
    Sales: "ការលក់",
    "Product sales": "ការលក់ផលិតផល",
    "Cashier performance": "លទ្ធផលការងារអ្នកគិតលុយ",
    From: "ចាប់ពី",
    To: "ដល់",
    Discounts: "ការបញ្ចុះតម្លៃ",
    "Inventory cost": "ថ្លៃដើមសារពើភ័ណ្ឌ",
    "Quantity sold": "បរិមាណបានលក់",
    "No report rows": "មិនមានទិន្នន័យរបាយការណ៍ទេ",
    "Try a wider date range.": "សាកល្បងជ្រើសរើសចន្លោះកាលបរិច្ឆេទធំជាងនេះ។",
    "CSV report exported.": "បាននាំចេញរបាយការណ៍ CSV។",
    "Configuration printed on receipts and used for transactions.":
        "ការកំណត់ដែលបង្ហាញលើបង្កាន់ដៃ និងប្រើក្នុងប្រតិបត្តិការ។",
    "Store name": "ឈ្មោះហាង",
    "Store address": "អាសយដ្ឋានហាង",
    "Store phone": "លេខទូរស័ព្ទហាង",
    "Default currency": "រូបិយប័ណ្ណលំនាំដើម",
    "Tax rate": "អត្រាពន្ធ",
    "Not configured": "មិនទាន់កំណត់",
    "Update store details": "ធ្វើបច្ចុប្បន្នភាពព័ត៌មានហាង",
    "These values come from": "តម្លៃទាំងនេះមកពី",
    "This page never": "ទំព័រនេះមិនដែល",
    "Change the matching": "ផ្លាស់ប្តូរតម្លៃដែលត្រូវគ្នា",
    "values and restart Laravel. This page never":
        "ហើយចាប់ផ្តើម Laravel ឡើងវិញ។ ទំព័រនេះមិនបង្ហាញ",
    "displays database credentials.": "ព័ត៌មានសម្ងាត់មូលដ្ឋានទិន្នន័យទេ។",
    ". Change the matching values and restart Laravel. This page never displays database credentials.":
        ". ផ្លាស់ប្តូរតម្លៃដែលត្រូវគ្នា ហើយចាប់ផ្តើម Laravel ឡើងវិញ។ ទំព័រនេះមិនបង្ហាញព័ត៌មានសម្ងាត់មូលដ្ឋានទិន្នន័យទេ។",
    "Your profile": "ប្រវត្តិរូបរបស់អ្នក",
    "Your account and access details.": "ព័ត៌មានគណនី និងសិទ្ធិចូលប្រើរបស់អ្នក។",
    "Full name": "ឈ្មោះពេញ",
    Employee: "បុគ្គលិក",
    Role: "តួនាទី",
    manager: "អ្នកគ្រប់គ្រង",
    administrator: "អ្នកគ្រប់គ្រងប្រព័ន្ធ",
    admin: "អ្នកគ្រប់គ្រង",
    Manager: "អ្នកគ្រប់គ្រង",
    Administrator: "អ្នកគ្រប់គ្រងប្រព័ន្ធ",
    Admin: "អ្នកគ្រប់គ្រង",
    cashier: "អ្នកគិតលុយ",
    categories: "ប្រភេទ",
    customers: "អតិថិជន",
    suppliers: "អ្នកផ្គត់ផ្គង់",
    employees: "បុគ្គលិក",
    piece: "ដុំ",
    pieces: "ដុំ",
    bottle: "ដប",
    box: "ប្រអប់",
    pack: "កញ្ចប់",
    kg: "គីឡូក្រាម",
    liter: "លីត្រ",
    "Account status": "ស្ថានភាពគណនី",
    Active: "សកម្ម",
    active: "សកម្ម",
    Inactive: "អសកម្ម",
    inactive: "អសកម្ម",
    Email: "អ៊ីមែល",
    Phone: "ទូរស័ព្ទ",
    Address: "អាសយដ្ឋាន",
    Contact: "ទំនាក់ទំនង",
    "Contact person": "អ្នកទំនាក់ទំនង",
    "Customer name": "ឈ្មោះអតិថិជន",
    "Supplier name": "ឈ្មោះអ្នកផ្គត់ផ្គង់",
    "Product name": "ឈ្មោះផលិតផល",
    "Category name": "ឈ្មោះប្រភេទ",
    Barcode: "បាកូដ",
    Unit: "ឯកតា",
    Price: "តម្លៃ",
    "Selling price (USD)": "តម្លៃលក់ (USD)",
    "Cost price (USD)": "តម្លៃដើម (USD)",
    "Opening stock": "ស្តុកដំបូង",
    "Current stock": "ស្តុកបច្ចុប្បន្ន",
    "Low stock threshold": "កម្រិតស្តុកទាប",
    Description: "ការពិពណ៌នា",
    "Choose…": "ជ្រើសរើស…",
    "Leave password empty to keep the current password.":
        "ទុកពាក្យសម្ងាត់ទទេ ដើម្បីរក្សាពាក្យសម្ងាត់បច្ចុប្បន្ន។",
    "Use the Inventory page to adjust stock levels.":
        "ប្រើទំព័រសារពើភ័ណ្ឌដើម្បីកែតម្រូវកម្រិតស្តុក។",
    Actions: "សកម្មភាព",
    Edit: "កែសម្រួល",
    Add: "បន្ថែម",
    Delete: "លុប",
    Deactivate: "បិទដំណើរការ",
    Cancel: "បោះបង់",
    "Save changes": "រក្សាទុកការផ្លាស់ប្តូរ",
    Close: "បិទ",
    Previous: "មុន",
    Next: "បន្ទាប់",
    History: "ប្រវត្តិ",
    "No history yet": "មិនទាន់មានប្រវត្តិទេ",
    "Related records will appear here.":
        "កំណត់ត្រាដែលពាក់ព័ន្ធនឹងបង្ហាញនៅទីនេះ។",
    "Add the first record to get started.":
        "បន្ថែមកំណត់ត្រាដំបូងដើម្បីចាប់ផ្តើម។",
    "Nothing here yet": "មិនទាន់មានទិន្នន័យទេ",
    "New records will appear here.": "កំណត់ត្រាថ្មីនឹងបង្ហាញនៅទីនេះ។",
    "No results found": "រកមិនឃើញលទ្ធផលទេ",
    "Try a different search.": "សាកល្បងពាក្យស្វែងរកផ្សេង។",
    "Search…": "ស្វែងរក…",
    "Record updated.": "បានធ្វើបច្ចុប្បន្នភាពកំណត់ត្រា។",
    "Something went wrong.": "មានបញ្ហាកើតឡើង។",
    "The username or password is incorrect.":
        "ឈ្មោះអ្នកប្រើ ឬពាក្យសម្ងាត់មិនត្រឹមត្រូវទេ។",
    "Welcome back.": "សូមស្វាគមន៍ត្រឡប់មកវិញ។",
    "Your sign-in session expired. Refresh the page and try again.":
        "វគ្គចូលប្រើរបស់អ្នកបានផុតកំណត់។ សូមផ្ទុកទំព័រឡើងវិញ ហើយព្យាយាមម្តងទៀត។",
    "Search products": "ស្វែងរកផលិតផល",
    "Search categories": "ស្វែងរកប្រភេទ",
    "Search suppliers": "ស្វែងរកអ្នកផ្គត់ផ្គង់",
    "Search customers": "ស្វែងរកអតិថិជន",
    "Search employees": "ស្វែងរកបុគ្គលិក",
    "Manage categories for your store.": "គ្រប់គ្រងប្រភេទទំនិញរបស់ហាង។",
    "Manage suppliers for your store.": "គ្រប់គ្រងអ្នកផ្គត់ផ្គង់របស់ហាង។",
    "Manage customers for your store.": "គ្រប់គ្រងអតិថិជនរបស់ហាង។",
    "Manage employees for your store.": "គ្រប់គ្រងបុគ្គលិករបស់ហាង។",
    "Manage products for your store.": "គ្រប់គ្រងផលិតផលរបស់ហាង។",
    "Manage product information, pricing, and availability.":
        "គ្រប់គ្រងព័ត៌មាន តម្លៃ និងស្ថានភាពផលិតផល។",
    "Product saved.": "បានរក្សាទុកផលិតផល។",
    "Category saved.": "បានរក្សាទុកប្រភេទ។",
    "Supplier saved.": "បានរក្សាទុកអ្នកផ្គត់ផ្គង់។",
    "Customer saved.": "បានរក្សាទុកអតិថិជន។",
    "Employee saved.": "បានរក្សាទុកបុគ្គលិក។",
    "Products yet": "ផលិតផលទេ",
    "No products yet": "មិនទាន់មានផលិតផលទេ",
    "No categories yet": "មិនទាន់មានប្រភេទទេ",
    "No suppliers yet": "មិនទាន់មានអ្នកផ្គត់ផ្គង់ទេ",
    "No customers yet": "មិនទាន់មានអតិថិជនទេ",
    "No employees yet": "មិនទាន់មានបុគ្គលិកទេ",
    "Edit Product": "កែសម្រួលផលិតផល",
    "Edit Category": "កែសម្រួលប្រភេទ",
    "Edit Supplier": "កែសម្រួលអ្នកផ្គត់ផ្គង់",
    "Edit Customer": "កែសម្រួលអតិថិជន",
    "Edit Employee": "កែសម្រួលបុគ្គលិក",
    "Add Product": "បន្ថែមផលិតផល",
    "Add Category": "បន្ថែមប្រភេទ",
    "Add Supplier": "បន្ថែមអ្នកផ្គត់ផ្គង់",
    "Add Customer": "បន្ថែមអតិថិជន",
    "Add Employee": "បន្ថែមបុគ្គលិក",
    "＋ Add product": "＋ បន្ថែមផលិតផល",
    "＋ Add category": "＋ បន្ថែមប្រភេទ",
    "＋ Add supplier": "＋ បន្ថែមអ្នកផ្គត់ផ្គង់",
    "＋ Add customer": "＋ បន្ថែមអតិថិជន",
    "＋ Add employee": "＋ បន្ថែមបុគ្គលិក",
    "Reason for voiding this sale:": "មូលហេតុនៃការលុបចោលការលក់នេះ៖",
    "Search products, customers, or transactions...": "ស្វែងរកផលិតផល អតិថិជន ឬប្រតិបត្តិការ...",
    "Open point of sale": "បើកទំព័រលក់",
    "Latest sales from your store": "ការលក់ថ្មីៗពីហាងរបស់អ្នក",
    "Invoice / Ref": "វិក្កយបត្រ / លេខយោង",
    "Critical": "ធ្ងន់ធ្ងរ",
    "No transactions yet. Your first sale will appear here.": "មិនទាន់មានប្រតិបត្តិការទេ។ ការលក់ដំបូងរបស់អ្នកនឹងបង្ហាញនៅទីនេះ។",
    "No products are at or below their minimum stock level.": "មិនមានផលិតផលដែលស្តុកដល់ ឬក្រោមកម្រិតអប្បបរមាទេ។",
    "No matching records found.": "រកមិនឃើញកំណត់ត្រាដែលត្រូវគ្នាទេ។",
    "Transactions": "ប្រតិបត្តិការ",
};
const translateMessage = (message, language) => {
    if (typeof message !== "string" || language !== "km") return message;
    const leading = message.match(/^\s*/)?.[0] || "";
    const trailing = message.match(/\s*$/)?.[0] || "";
    const key = message.trim().replace(/\s+/g, " ");
    if (!key) return message;
    let translated = khmerMessages[key];
    if (!translated) {
        const patterns = [
            [
                /^Page (\d+) of (\d+)$/,
                (_, page, pages) => `ទំព័រ ${page} នៃ ${pages}`,
            ],
            [/^Method (\d+)$/, (_, index) => `វិធីសាស្ត្រ ${index}`],
            [/^Remove payment (\d+)$/, (_, index) => `លុបការទូទាត់ ${index}`],
            [
                /^Amount \(([^)]+)\)$/,
                (_, currency) => `ចំនួនទឹកប្រាក់ (${currency})`,
            ],
            [
                /^Discount \(([^)]+)\)$/,
                (_, currency) => `បញ្ចុះតម្លៃ (${currency})`,
            ],
            [/^Cashier: (.+)$/, (_, name) => `អ្នកគិតលុយ៖ ${name}`],
            [/^Receipt · (.+)$/, (_, invoice) => `បង្កាន់ដៃ · ${invoice}`],
            [
                /^Void (.+) and return the items to stock\?$/,
                (_, invoice) =>
                    `លុបចោល ${invoice} ហើយបញ្ចូលទំនិញត្រឡប់ទៅស្តុកវិញឬ?`,
            ],
            [
                /^Deactivate or delete (.+)\?$/,
                (_, name) => `បិទ ឬលុប ${name} ឬ?`,
            ],
            [
                /^(.+) · (products|purchases|sales)$/,
                (_, name, kind) =>
                    `${name} · ${translateMessage(kind, language)}`,
            ],
            [/^Charge (.+)$/, (_, total) => `ទូទាត់ ${total}`],
            [/^(\d+) transactions$/, (_, count) => `${count} ប្រតិបត្តិការ`],
            [
                /^(\d+) low · (\d+) out$/,
                (_, low, out) => `ស្តុកទាប ${low} · អស់ស្តុក ${out}`,
            ],
        ];
        for (const [pattern, render] of patterns) {
            const match = key.match(pattern);
            if (match) {
                translated = render(...match);
                break;
            }
        }
    }
    return translated ? `${leading}${translated}${trailing}` : message;
};
const useLanguage = () => useContext(LanguageContext);
const translateTree = (node, t) => {
    if (Array.isArray(node))
        return node.map((child) => translateTree(child, t));
    if (typeof node === "string") return t(node);
    if (!React.isValidElement(node)) return node;
    if (
        node.type === React.Fragment ||
        node.type === Link ||
        typeof node.type === "string"
    ) {
        const props = { ...node.props };
        if (typeof node.type === "string") {
            ["aria-label", "placeholder", "title"].forEach((attribute) => {
                if (typeof props[attribute] === "string")
                    props[attribute] = t(props[attribute]);
            });
        }
        return React.cloneElement(
            node,
            props,
            translateTree(node.props.children, t),
        );
    }
    return node;
};
function Translate({ children }) {
    const { t } = useLanguage();
    return <>{translateTree(children, t)}</>;
}

const api = axios.create({
    baseURL: "/api",
    headers: {
        Accept: "application/json",
        "X-Requested-With": "XMLHttpRequest",
    },
    withCredentials: true,
    withXSRFToken: true,
});
const csrf = document
    .querySelector('meta[name="csrf-token"]')
    ?.getAttribute("content");
if (csrf) api.defaults.headers.common["X-CSRF-TOKEN"] = csrf;
let csrfRefreshPromise = null;
const refreshCsrfToken = () => {
    if (!csrfRefreshPromise) {
        csrfRefreshPromise = api
            .get("/csrf-token", { params: { _: Date.now() } })
            .then((response) => {
                const token = response.data.csrf_token;
                api.defaults.headers.common["X-CSRF-TOKEN"] = token;
                document
                    .querySelector('meta[name="csrf-token"]')
                    ?.setAttribute("content", token);
                return token;
            })
            .finally(() => {
                csrfRefreshPromise = null;
            });
    }
    return csrfRefreshPromise;
};
api.interceptors.response.use(
    (response) => response,
    async (error) => {
        const request = error.config;
        const isMutation = ["post", "put", "patch", "delete"].includes(
            String(request?.method || "").toLowerCase(),
        );
        if (
            error.response?.status === 419 &&
            isMutation &&
            request &&
            !request._csrfRetried
        ) {
            request._csrfRetried = true;
            try {
                const token = await refreshCsrfToken();
                request.headers = request.headers || {};
                request.headers["X-CSRF-TOKEN"] = token;
                return api.request(request);
            } catch (refreshError) {
                return Promise.reject(refreshError);
            }
        }
        return Promise.reject(error);
    },
);
const role = (user) => String(user?.role || "").toLowerCase();
const manager = (user) =>
    ["admin", "administrator", "manager"].includes(role(user));
const admin = (user) => ["admin", "administrator"].includes(role(user));
const money = (value, currency = "USD") =>
    new Intl.NumberFormat("en-US", {
        style: "currency",
        currency,
        maximumFractionDigits: currency === "KHR" ? 0 : 2,
    }).format(Number(value || 0));
const appLocale = () =>
    document.documentElement.lang === "km" ? "km-KH" : "en-US";
const productArt = (product) => {
    const name =
        `${product?.product_name || ""} ${product?.category?.category_name || ""}`.toLowerCase();
    if (/milk/.test(name)) return "🥛";
    if (/water|drink|beverage|juice|soda|cola/.test(name)) return "🥤";
    if (/noodle|ramen|pasta/.test(name)) return "🍜";
    if (/bread|bakery|cake|pastry/.test(name)) return "🍞";
    if (/egg/.test(name)) return "🥚";
    if (/oil|soap|shampoo|detergent|household/.test(name)) return "🧴";
    if (/fruit|apple|banana|orange|vegetable|produce/.test(name)) return "🍎";
    if (/snack|chip|candy|chocolate/.test(name)) return "🍪";
    return "📦";
};
const productImage = (product) => {
    const name =
        `${product?.product_name || ""} ${product?.category?.category_name || ""}`.toLowerCase();
    return /coca(?:[\s-]*cola)?|coke/.test(name) ? cocaColaCan : null;
};
const ProductArtwork = ({ product, className }) => {
    const image = productImage(product);
    return (
        <span
            className={`${className}${image ? " has-product-image" : ""}`}
            aria-hidden="true"
        >
            {image ? (
                <img
                    src={image}
                    alt=""
                    style={{
                        display: "block",
                        width: "auto",
                        height: "100%",
                        maxWidth: "100%",
                        maxHeight: "100%",
                        objectFit: "contain",
                        objectPosition: "center",
                    }}
                />
            ) : (
                productArt(product)
            )}
        </span>
    );
};

const CODE128_PATTERNS = [
    "212222", "222122", "222221", "121223", "121322", "131222", "122213", "122312", "132212", "221213",
    "221312", "231212", "112232", "122132", "122231", "113222", "123122", "123221", "223211", "221132",
    "221231", "213212", "223112", "312131", "311222", "321122", "321221", "312212", "322112", "322211",
    "212123", "212321", "232121", "111323", "131123", "131321", "112313", "132113", "132311", "211313",
    "231113", "231311", "112133", "112331", "132131", "113123", "113321", "133121", "313121", "211331",
    "231131", "213113", "213311", "213131", "311123", "311321", "331121", "312113", "312311", "332111",
    "314111", "221411", "431111", "111224", "111422", "121124", "121421", "141122", "141221", "112214",
    "112412", "122114", "122411", "142112", "142211", "241211", "221114", "413111", "241112", "134111", "111242",
    "121142", "121241", "114212", "124112", "124211", "411212", "421112", "421211", "212141", "214121",
    "412121", "111143", "111341", "131141", "114113", "114311", "411113", "411311", "113141", "114131",
    "311141", "411131", "211412", "211214", "211232", "2331112",
];

const hasValidGtinCheckDigit = (value) => {
    if (!/^\d+$/.test(value) || ![8, 12, 13].includes(value.length)) return false;
    let sum = 0;
    let weight = 3;
    for (let index = value.length - 2; index >= 0; index -= 1) {
        sum += Number(value[index]) * weight;
        weight = weight === 3 ? 1 : 3;
    }
    return (10 - (sum % 10)) % 10 === Number(value.at(-1));
};

const barcodeGraphic = (rawValue) => {
    const value = String(rawValue || "").trim();
    if (!value) return null;
    let format = "Code 128";
    let modules = "";
    if (value.length === 13 && hasValidGtinCheckDigit(value)) {
        const left = ["0001101", "0011001", "0010011", "0111101", "0100011", "0110001", "0101111", "0111011", "0110111", "0001011"];
        const group = ["0100111", "0110011", "0011011", "0100001", "0011101", "0111001", "0000101", "0010001", "0001001", "0010111"];
        const right = left.map((pattern) => [...pattern].map((bit) => bit === "1" ? "0" : "1").join(""));
        const parity = ["LLLLLL", "LLGLGG", "LLGGLG", "LLGGGL", "LGLLGG", "LGGLLG", "LGGGLL", "LGLGLG", "LGLGGL", "LGGLGL"][Number(value[0])];
        modules = "101";
        for (let index = 1; index <= 6; index += 1) modules += (parity[index - 1] === "L" ? left : group)[Number(value[index])];
        modules += "01010";
        for (let index = 7; index <= 12; index += 1) modules += right[Number(value[index])];
        modules += "101";
        format = "EAN-13";
    } else if (value.length === 12 && hasValidGtinCheckDigit(value)) {
        const expanded = `0${value}`;
        const graphic = barcodeGraphic(expanded);
        return graphic ? { ...graphic, format: "UPC-A" } : null;
    } else if (value.length === 8 && hasValidGtinCheckDigit(value)) {
        const left = ["0001101", "0011001", "0010011", "0111101", "0100011", "0110001", "0101111", "0111011", "0110111", "0001011"];
        const right = left.map((pattern) => [...pattern].map((bit) => bit === "1" ? "0" : "1").join(""));
        modules = "101";
        for (let index = 0; index < 4; index += 1) modules += left[Number(value[index])];
        modules += "01010";
        for (let index = 4; index < 8; index += 1) modules += right[Number(value[index])];
        modules += "101";
        format = "EAN-8";
    } else {
        if ([...value].some((character) => character.charCodeAt(0) < 32 || character.charCodeAt(0) > 126)) return null;
        const codes = [104, ...[...value].map((character) => character.charCodeAt(0) - 32)];
        const checksum = codes.reduce((sum, code, index) => sum + (index === 0 ? code : code * index), 0) % 103;
        modules = [...codes, checksum, 106].map((code) => CODE128_PATTERNS[code]).join("");
    }
    const bars = [];
    let x = 10;
    let isBar = true;
    if (format === "Code 128") {
        for (const run of modules) {
            const width = Number(run);
            if (isBar) bars.push({ x, width });
            x += width;
            isBar = !isBar;
        }
    } else {
        for (let index = 0; index < modules.length;) {
            if (modules[index] !== "1") {
                index += 1;
                continue;
            }
            const start = index;
            while (modules[index] === "1") index += 1;
            bars.push({ x: x + start, width: index - start });
        }
        x += modules.length;
    }
    return { format, bars, width: x + 10 };
};

function BarcodeGraphic({ value }) {
    const graphic = barcodeGraphic(value);
    if (!value) return <small className="barcode-missing">No barcode available</small>;
    if (!graphic) return <small className="barcode-missing">Barcode contains unsupported characters</small>;
    return (
        <div className="product-barcode">
            <svg viewBox={`0 0 ${graphic.width} 48`} role="img" aria-label={`${graphic.format} barcode ${value}`} preserveAspectRatio="none">
                {graphic.bars.map((bar, index) => <rect key={index} x={bar.x} y="2" width={bar.width} height="44" fill="currentColor" />)}
            </svg>
            <span>{value}</span>
        </div>
    );
}

function CameraBarcodeScanner({ onDetected, onClose }) {
    const videoRef = useRef(null);
    const detectedRef = useRef(onDetected);
    detectedRef.current = onDetected;
    const [status, setStatus] = useState("Starting camera…");
    useEffect(() => {
        let stream;
        let timer;
        let stopped = false;
        let scanning = false;
        let detector;
        const stop = () => {
            stopped = true;
            clearInterval(timer);
            stream?.getTracks().forEach((track) => track.stop());
        };
        const start = async () => {
            if (!navigator.mediaDevices?.getUserMedia) {
                setStatus("Camera access requires HTTPS or localhost. Enter the barcode manually.");
                return;
            }
            if (!("BarcodeDetector" in window)) {
                setStatus("This browser does not support camera barcode scanning. Enter the barcode manually.");
                return;
            }
            try {
                const supported = await window.BarcodeDetector.getSupportedFormats?.();
                const formats = ["ean_13", "ean_8", "upc_a", "code_128"].filter((format) => !supported || supported.includes(format));
                if (!formats.length) {
                    setStatus("This browser cannot scan supported product barcodes. Enter the barcode manually.");
                    return;
                }
                detector = new window.BarcodeDetector({ formats });
                stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: { ideal: "environment" } }, audio: false });
                if (stopped) {
                    stream.getTracks().forEach((track) => track.stop());
                    return;
                }
                videoRef.current.srcObject = stream;
                await videoRef.current.play();
                setStatus("Point the camera at a product barcode.");
                timer = setInterval(async () => {
                    if (scanning || stopped || !videoRef.current || videoRef.current.readyState < 2) return;
                    scanning = true;
                    try {
                        const results = await detector.detect(videoRef.current);
                        if (!stopped && results[0]?.rawValue) {
                            stop();
                            detectedRef.current(results[0].rawValue);
                        }
                    } catch {
                        setStatus("Could not read that barcode. Keep it centered and try again.");
                    } finally {
                        scanning = false;
                    }
                }, 300);
            } catch {
                setStatus("Camera permission was denied or the camera is unavailable. Enter the barcode manually.");
            }
        };
        start();
        return stop;
    }, []);
    return (
        <Modal title="Scan product barcode" close={onClose}>
            <div className="barcode-camera">
                <video ref={videoRef} muted playsInline />
                <p>{status}</p>
                <Button className="secondary" onClick={onClose}>Close scanner</Button>
            </div>
        </Modal>
    );
}

const errorText = (error) =>
    (error?.response?.status === 419
        ? "Your sign-in session expired. Refresh the page and try again."
        : null) ||
    error?.response?.data?.message ||
    Object.values(error?.response?.data?.errors || {}).flat()[0] ||
    error.message ||
    "Something went wrong.";
const pathValue = (object, path) =>
    path.split(".").reduce((value, key) => value?.[key], object);

function App() {
    const [user, setUser] = useState(undefined);
    const [toast, setToast] = useState(null);
    const [language, setLanguageState] = useState(() => {
        try {
            return localStorage.getItem("minimart-language") === "km"
                ? "km"
                : "en";
        } catch {
            return "en";
        }
    });
    const setLanguage = useCallback((nextLanguage) => {
        const selectedLanguage = nextLanguage === "km" ? "km" : "en";
        document.documentElement.lang = selectedLanguage;
        setLanguageState(selectedLanguage);
    }, []);
    const t = useCallback(
        (message) => translateMessage(message, language),
        [language],
    );
    const notify = useCallback((message, kind = "success") => {
        setToast({ message, kind });
        window.setTimeout(() => setToast(null), 3500);
    }, []);
    useEffect(() => {
        document.documentElement.lang = language;
        try {
            localStorage.setItem("minimart-language", language);
        } catch {
            // The app still works if browser storage is unavailable.
        }
    }, [language]);
    useEffect(() => {
        api.get("/me")
            .then((response) => setUser(response.data.user))
            .catch(() => setUser(null));
    }, []);
    const signOut = async () => {
        try {
            await api.post("/logout");
        } finally {
            setUser(null);
        }
    };
    if (user === undefined)
        return (
            <div className="loading-screen">
                <span className="spinner" /> {t("Loading MiniMart…")}
            </div>
        );
    return (
        <LanguageContext.Provider value={{ language, setLanguage, t }}>
            {user ? (
                <Shell user={user} signOut={signOut} notify={notify} />
            ) : (
                <Login onLogin={setUser} notify={notify} />
            )}
            {toast && (
                <div className={`toast ${toast.kind}`}>
                    <Translate>{toast.message}</Translate>
                </div>
            )}
        </LanguageContext.Provider>
    );
}

const navigation = [
    ["Workspace", [["/", "Overview", "overview", "manager"], ["/pos", "Point of sale", "cart"]]],
    ["Catalog", [["/products", "Products", "products"], ["/categories", "Categories", "categories"]]],
    ["Operations", [["/suppliers", "Suppliers", "suppliers", "manager"], ["/purchases", "Purchases", "purchases", "manager"], ["/inventory", "Inventory", "inventory", "manager"], ["/customers", "Customers", "customers"]]],
    ["Insights", [["/sales", "Sales history", "sales"], ["/payments", "Payments", "payments", "manager"], ["/reports", "Reports", "reports", "manager"]]],
    ["Administration", [["/employees", "Employees", "employees", "admin"], ["/settings", "Store settings", "settings", "admin"]]],
];
function Shell({ user, signOut, notify }) {
    const location = useLocation();
    const { language } = useLanguage();
    const onPos = location.pathname.startsWith("/pos");
    const [sidebarOpen, setSidebarOpen] = useState(false);
    useEffect(() => setSidebarOpen(false), [location.pathname]);
    const groups = navigation
        .map(([name, items]) => [
            name,
            items.filter(
                (item) =>
                    !item[3] ||
                    (item[3] === "manager" ? manager(user) : admin(user)),
            ),
        ])
        .filter(([, items]) => items.length);
    const page =
        groups
            .flatMap(([, items]) => items)
            .find(
                ([path]) => path !== "/" && location.pathname.startsWith(path),
            )?.[1] || (location.pathname === "/profile" ? "Profile" : "Overview");
    return (
        <Translate>
            <div className={"app-shell " + (onPos ? "pos-shell " : "") + (sidebarOpen && !onPos ? "sidebar-open " : "") + (location.pathname === "/" ? "dashboard-shell" : "")}>
                <aside className="sidebar">
                    <button className="sidebar-close" type="button" onClick={() => setSidebarOpen(false)} aria-label="Close navigation"><AppIcon name="close" size={21} /></button>
                    <Link to="/" className="brand">
                        <span className="brand-mark">M</span>
                        <span>
                            <b>MiniMart</b>
                            <small>STORE OPERATIONS</small>
                        </span>
                    </Link>
                    <div className="store-chip">
                        <i /> Store is open <span>● Live</span>
                    </div>
                    <nav>
                        {groups.map(([group, items]) => (
                            <div className="nav-group" key={group}>
                                <small>{group}</small>
                                {items.map(([path, label, icon]) => (
                                    <Link
                                        key={path}
                                        to={path}
                                        className={`nav-link ${(path === "/" ? location.pathname === "/" : location.pathname.startsWith(path)) ? "active" : ""}`}
                                    >
                                        <span className="nav-icon"><AppIcon name={icon} size={19} /></span>
                                        {label}
                                    </Link>
                                ))}
                            </div>
                        ))}
                    </nav>
                    <div className="sidebar-bottom">
                        <div className="help-box">
                            <b>Need a hand?</b>
                            <small>MiniMart POS · Retail operations</small>
                        </div>
                        <div className="account">
                            <span className="avatar">
                                {user.full_name?.slice(0, 1)?.toUpperCase()}
                            </span>
                            <span className="account-name">
                                <b>{user.full_name}</b>
                                <small>{user.role}</small>
                            </span>
                            <button title="Sign out" onClick={signOut}>
                                ↗
                            </button>
                        </div>
                    </div>
                </aside>
                {!onPos && <button className="sidebar-backdrop" type="button" aria-label="Close navigation" onClick={() => setSidebarOpen(false)} />}
                <main className="main-area">
                    <header className="topbar">
                        {onPos ? (
                            <>
                                <div className="pos-store-tag">
                                    <span aria-hidden="true">▣</span>
                                    <b>MiniMart</b><i>/</i><b className="pos-current-page">{page}</b>
                                </div>
                                <div className="pos-topbar-actions">
                                    <LanguageSwitch />
                                    <Link to="/profile" className="user-menu">
                                        <span className="avatar mini">
                                            {user.full_name
                                                ?.slice(0, 1)
                                                ?.toUpperCase()}
                                        </span>
                                        Cashier: {user.full_name}
                                    </Link>
                                    <span className="pos-date">
                                        <span aria-hidden="true">▦</span>
                                        {new Date().toLocaleDateString(
                                            language === "km"
                                                ? "km-KH"
                                                : "en-US",
                                            {
                                                month: "short",
                                                day: "numeric",
                                                year: "numeric",
                                            },
                                        )}
                                    </span>
                                </div>
                            </>
                        ) : (
                            <>
                                <div>
                                    <button className="mobile-nav-toggle" type="button" onClick={() => setSidebarOpen(true)} aria-label="Open navigation"><AppIcon name="menu" size={21} /></button>
                                    <span>MiniMart</span>
                                    <i>/</i>
                                    <b>{page}</b>
                                </div>
                                <div className="topbar-actions">
                                    <LanguageSwitch />
                                    <Link to="/profile" className="user-menu">
                                        <span className="avatar mini">
                                            {user.full_name
                                                ?.slice(0, 1)
                                                ?.toUpperCase()}
                                        </span>
                                        {user.full_name}
                                        <span>⌄</span>
                                    </Link>
                                </div>
                            </>
                        )}
                    </header>
                    <section className="page-wrap">
                        <Routes>
                            <Route
                                path="/"
                                element={
                                    manager(user) ? (
                                        <Dashboard user={user} onToggleSidebar={() => setSidebarOpen((open) => !open)} />
                                    ) : (
                                        <Navigate to="/pos" replace />
                                    )
                                }
                            />
                            <Route
                                path="/pos"
                                element={<Pos user={user} notify={notify} />}
                            />
                            <Route
                                path="/products"
                                element={
                                    <ResourcePage
                                        name="products"
                                        user={user}
                                        notify={notify}
                                    />
                                }
                            />
                            <Route
                                path="/categories"
                                element={
                                    <ResourcePage
                                        name="categories"
                                        user={user}
                                        notify={notify}
                                    />
                                }
                            />
                            <Route
                                path="/suppliers"
                                element={
                                    <ResourcePage
                                        name="suppliers"
                                        user={user}
                                        notify={notify}
                                    />
                                }
                            />
                            <Route
                                path="/customers"
                                element={
                                    <ResourcePage
                                        name="customers"
                                        user={user}
                                        notify={notify}
                                    />
                                }
                            />
                            <Route
                                path="/employees"
                                element={
                                    <ResourcePage
                                        name="employees"
                                        user={user}
                                        notify={notify}
                                    />
                                }
                            />
                            <Route
                                path="/purchases"
                                element={<Purchases notify={notify} />}
                            />
                            <Route
                                path="/inventory"
                                element={<Inventory notify={notify} />}
                            />
                            <Route
                                path="/sales"
                                element={<Sales user={user} notify={notify} />}
                            />
                            <Route
                                path="/payments"
                                element={<Payments notify={notify} />}
                            />
                            <Route
                                path="/reports"
                                element={<Reports notify={notify} />}
                            />
                            <Route path="/settings" element={<Settings />} />
                            <Route
                                path="/profile"
                                element={<Profile user={user} />}
                            />
                            <Route
                                path="*"
                                element={
                                    <Empty
                                        title="Page not found"
                                        detail="Choose a page from the store menu."
                                    />
                                }
                            />
                        </Routes>
                    </section>
                </main>
            </div>
        </Translate>
    );
}

function LanguageSwitch({ className = "" }) {
    const { language, setLanguage, t } = useLanguage();
    return (
        <div
            className={`language-switch ${className}`}
            aria-label={t("Language")}
        >
            <button
                type="button"
                className={language === "en" ? "active" : ""}
                aria-pressed={language === "en"}
                onClick={() => setLanguage("en")}
            >
                EN
            </button>
            <button
                type="button"
                className={language === "km" ? "active" : ""}
                aria-pressed={language === "km"}
                onClick={() => setLanguage("km")}
            >
                ខ្មែរ
            </button>
        </div>
    );
}

function Login({ onLogin, notify }) {
    const [username, setUsername] = useState("");
    const [password, setPassword] = useState("");
    const [showPassword, setShowPassword] = useState(false);
    const [busy, setBusy] = useState(false);
    const navigate = useNavigate();
    const submit = async (event) => {
        event.preventDefault();
        setBusy(true);
        try {
            await refreshCsrfToken();
            const result = await api.post("/login", { username, password });
            onLogin(result.data.user);
            notify("Welcome back.");
            navigate("/");
        } catch (error) {
            notify(errorText(error), "error");
        } finally {
            setBusy(false);
        }
    };
    return (
        <Translate>
            <div className="login-page">
                <LanguageSwitch className="login-language-switch" />
                <div
                    className="login-art"
                    role="img"
                    aria-label="Pink MiniMart grocery store checkout"
                />
                <section className="login-card" aria-labelledby="login-title">
                    <div className="login-card-content">
                        <div className="brand login-brand">
                            <span className="brand-mark" aria-hidden="true">
                                <svg viewBox="0 0 32 32" fill="none">
                                    <path d="M3.5 5h3l3.2 15.1a2.5 2.5 0 0 0 2.5 2h12.2a2.5 2.5 0 0 0 2.4-1.8L29 11H8" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" />
                                    <path d="M11 16h15M12.5 21.8l-1 2.8" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" />
                                    <circle cx="13" cy="27" r="1.8" fill="currentColor" />
                                    <circle cx="24" cy="27" r="1.8" fill="currentColor" />
                                </svg>
                            </span>
                            <span className="login-wordmark">
                                <b>MiniMart</b>
                                <small>POS SYSTEM</small>
                            </span>
                        </div>

                        <header className="login-heading">
                            <h1 id="login-title">Welcome Back</h1>
                            <p>Sign in to access your MiniMart POS</p>
                        </header>

                        <div className="login-security" role="note">
                            <svg viewBox="0 0 24 24" fill="none" aria-hidden="true">
                                <path d="M12 3 20 6v5.4c0 4.8-3.4 8.2-8 9.6-4.6-1.4-8-4.8-8-9.6V6l8-3Z" fill="currentColor" />
                                <path d="m8.5 12 2.3 2.3 4.8-5" stroke="white" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
                            </svg>
                            <span>Secure access to your retail dashboard</span>
                        </div>

                        <form className="stack-form login-form" onSubmit={submit}>
                            <label className="login-field">
                                <span className="login-field-label">Username</span>
                                <span className="login-input-wrap">
                                    <svg viewBox="0 0 24 24" fill="none" aria-hidden="true">
                                        <circle cx="12" cy="8" r="3.5" stroke="currentColor" strokeWidth="1.8" />
                                        <path d="M4.8 20v-1.4a7.2 7.2 0 0 1 14.4 0V20" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
                                    </svg>
                                    <input
                                        name="username"
                                        autoComplete="username"
                                        placeholder="Username"
                                        required
                                        value={username}
                                        onChange={(e) => setUsername(e.target.value)}
                                    />
                                </span>
                            </label>
                            <label className="login-field">
                                <span className="login-field-label">Password</span>
                                <span className="login-input-wrap">
                                    <svg viewBox="0 0 24 24" fill="none" aria-hidden="true">
                                        <rect x="5" y="10" width="14" height="11" rx="2" stroke="currentColor" strokeWidth="1.8" />
                                        <path d="M8 10V7a4 4 0 1 1 8 0v3m-4 4v3" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
                                    </svg>
                                    <input
                                        name="password"
                                        type={showPassword ? "text" : "password"}
                                        autoComplete="current-password"
                                        placeholder="Password"
                                        required
                                        value={password}
                                        onChange={(e) => setPassword(e.target.value)}
                                    />
                                    <button
                                        type="button"
                                        className="login-password-toggle"
                                        onClick={() => setShowPassword((visible) => !visible)}
                                        aria-label={showPassword ? "Hide password" : "Show password"}
                                        title={showPassword ? "Hide password" : "Show password"}
                                    >
                                        {showPassword ? (
                                            <svg viewBox="0 0 24 24" fill="none" aria-hidden="true">
                                                <path d="M3 3 21 21M10.6 10.7a2 2 0 0 0 2.7 2.7" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
                                                <path d="M9.9 5.2A10.8 10.8 0 0 1 12 5c5.2 0 8.7 4.2 9.8 6.5a1.2 1.2 0 0 1 0 1A13 13 0 0 1 18.7 16M6.2 6.3A13.6 13.6 0 0 0 2.2 11.5a1.2 1.2 0 0 0 0 1C3.3 14.8 6.8 19 12 19c1.1 0 2.1-.2 3-.6" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
                                            </svg>
                                        ) : (
                                            <svg viewBox="0 0 24 24" fill="none" aria-hidden="true">
                                                <path d="M2.2 11.5C3.3 9.2 6.8 5 12 5s8.7 4.2 9.8 6.5a1.2 1.2 0 0 1 0 1C20.7 14.8 17.2 19 12 19s-8.7-4.2-9.8-6.5a1.2 1.2 0 0 1 0-1Z" stroke="currentColor" strokeWidth="1.8" />
                                                <circle cx="12" cy="12" r="3" stroke="currentColor" strokeWidth="1.8" />
                                            </svg>
                                        )}
                                    </button>
                                </span>
                            </label>
                            <button className="button primary full login-submit" disabled={busy}>
                                <svg viewBox="0 0 24 24" fill="none" aria-hidden="true">
                                    <path d="M14 4h4a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2h-4M10 8l4 4-4 4m4-4H3" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
                                </svg>
                                <span>{busy ? "Signing in…" : "Sign In"}</span>
                            </button>
                        </form>

                        <footer className="login-footer">
                            <span className="login-footer-rule" />
                            <svg viewBox="0 0 28 28" fill="none" aria-hidden="true">
                                <path d="M3 12h22v12H3zM2 12l2.5-7h19L26 12M8 12v3a3 3 0 0 0 6 0v-3m0 0v3a3 3 0 0 0 6 0v-3" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round" strokeLinecap="round" />
                                <path d="M11 24v-5h6v5" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round" />
                            </svg>
                            <span className="login-footer-rule" />
                            <b>MiniMart POS</b>
                            <small>Retail Store Operations</small>
                        </footer>
                    </div>
                </section>
            </div>
        </Translate>
    );
}
function Heading({ eyebrow, title, description, action }) {
    const { t } = useLanguage();
    return (
        <div className="page-heading">
            <div>
                <span className="eyebrow">{t(eyebrow)}</span>
                <h1>{t(title)}</h1>
                {description && <p>{t(description)}</p>}
            </div>
            <Translate>{action}</Translate>
        </div>
    );
}
function Button({ className = "", children, ...props }) {
    return (
        <button className={`button ${className}`} {...props}>
            <Translate>{children}</Translate>
        </button>
    );
}
function Search({ value, onChange, placeholder = "Search…", onKeyDown }) {
    const { t } = useLanguage();
    return (
        <label className="search-box">
            <span>⌕</span>
            <input
                value={value}
                onChange={(e) => onChange(e.target.value)}
                onKeyDown={onKeyDown}
                placeholder={t(placeholder)}
            />
        </label>
    );
}
function Loading() {
    const { t } = useLanguage();
    return (
        <div className="loading">
            <span className="spinner" /> {t("Loading…")}
        </div>
    );
}
function ErrorMessage({ children }) {
    return children ? (
        <div className="inline-error">
            <Translate>{children}</Translate>
        </div>
    ) : null;
}
function Empty({
    title = "Nothing here yet",
    detail = "New records will appear here.",
}) {
    const { t } = useLanguage();
    return (
        <div className="empty-state">
            <span>◫</span>
            <b>{t(title)}</b>
            <small>{t(detail)}</small>
        </div>
    );
}
function Modal({ title, close, children, wide = false }) {
    const { t } = useLanguage();
    return (
        <div className="modal-backdrop" onMouseDown={close}>
            <section
                className={`modal ${wide ? "wide" : ""}`}
                onMouseDown={(e) => e.stopPropagation()}
            >
                <div className="modal-title">
                    <h2>{t(title)}</h2>
                    <button className="icon-button" onClick={close}>
                        ×
                    </button>
                </div>
                <Translate>{children}</Translate>
            </section>
        </div>
    );
}
function Pagination({ page, pages, setPage }) {
    return (
        pages > 1 && (
            <div className="pagination">
                <span>
                    Page {page} of {pages}
                </span>
                <div>
                    <Button
                        className="secondary compact"
                        disabled={page <= 1}
                        onClick={() => setPage(page - 1)}
                    >
                        Previous
                    </Button>
                    <Button
                        className="secondary compact"
                        disabled={page >= pages}
                        onClick={() => setPage(page + 1)}
                    >
                        Next
                    </Button>
                </div>
            </div>
        )
    );
}

const iconPaths = {
    overview: <><rect x="3.5" y="3.5" width="7" height="7" rx="1.5" /><rect x="13.5" y="3.5" width="7" height="7" rx="1.5" /><rect x="3.5" y="13.5" width="7" height="7" rx="1.5" /><rect x="13.5" y="13.5" width="7" height="7" rx="1.5" /></>,
    cart: <><circle cx="9" cy="20" r="1.4" /><circle cx="18" cy="20" r="1.4" /><path d="M2.5 3.5h2l2.2 11a2 2 0 0 0 2 1.6h9.6a2 2 0 0 0 1.9-1.4L22 8H5.2" /><path d="M8 11h11" /></>,
    products: <><path d="m12 2.8 8.5 4.6v9.2L12 21.2l-8.5-4.6V7.4L12 2.8Z" /><path d="m3.8 7.5 8.2 4.6 8.2-4.6M12 12.1v9" /></>,
    categories: <><path d="M3.5 12.5 12 4h8.5v8.5L12 21l-8.5-8.5Z" /><circle cx="16.5" cy="8" r="1" /></>,
    suppliers: <><path d="M3 6h11v11H3zM14 10h4l3 3v4h-7z" /><circle cx="7" cy="19" r="2" /><circle cx="18" cy="19" r="2" /></>,
    purchases: <><path d="M12 3v12m-5-5 5 5 5-5" /><path d="M4 17v3h16v-3" /></>,
    inventory: <><path d="m12 3 9 4.7-9 4.7-9-4.7L12 3Z" /><path d="m3 12 9 4.7 9-4.7M3 16.5l9 4.7 9-4.7" /></>,
    customers: <><circle cx="9" cy="8" r="3" /><path d="M3 20v-1a6 6 0 0 1 12 0v1M17 5.5a3 3 0 0 1 0 5.8m1 3.2a5 5 0 0 1 3 4.5V20" /></>,
    sales: <><path d="M3 19.5h18M5 16l4.5-5 3.3 2.8L19 6" /><path d="M14.8 6H19v4.2" /></>,
    payments: <><rect x="2.5" y="5" width="19" height="14" rx="2" /><path d="M3 9h18M7 15h4" /></>,
    cash: <><rect x="2.5" y="5" width="19" height="14" rx="2" /><circle cx="12" cy="12" r="3" /><path d="M6 9h.01M18 15h.01" /></>,
    card: <><rect x="2.5" y="5" width="19" height="14" rx="2" /><path d="M3 9h18M7 15h4" /></>,
    qr: <><path d="M3 3h7v7H3zM14 3h7v7h-7zM3 14h7v7H3z" /><path d="M14 14h3v3h-3zM20 14v3m-6 4h3m3-3v3" /></>,
    reports: <><path d="M4 20V11h4v9M10 20V4h4v16M16 20v-7h4v7" /></>,
    employees: <><circle cx="12" cy="8" r="3.5" /><path d="M4 20a8 8 0 0 1 16 0" /></>,
    settings: <><circle cx="12" cy="12" r="3" /><path d="m19 14 .1.1 1.4 1.1-1.4 2.4-1.8-.6a8 8 0 0 1-1.5.9l-.4 1.9h-2.8l-.4-1.9a8 8 0 0 1-1.5-.9l-1.8.6-1.4-2.4L7.9 14a7 7 0 0 1 0-1.8l-1.4-1.1 1.4-2.4 1.8.6a8 8 0 0 1 1.5-.9l.4-1.9h2.8l.4 1.9a8 8 0 0 1 1.5.9l1.8-.6 1.4 2.4-1.4 1.1a7 7 0 0 1 0 1.8Z" /></>,
    calendar: <><rect x="3" y="5" width="18" height="16" rx="2" /><path d="M7 3v4m10-4v4M3 10h18m-13 4h3m-3 3h3" /></>,
    search: <><circle cx="10.8" cy="10.8" r="6.7" /><path d="m16 16 5 5" /></>,
    bell: <><path d="M18 9a6 6 0 0 0-12 0c0 7-3 7-3 9h18c0-2-3-2-3-9ZM10 21h4" /></>,
    alert: <><path d="m10.2 4.1-8 14A2 2 0 0 0 4 21h16a2 2 0 0 0 1.8-2.9l-8-14a2 2 0 0 0-3.6 0Z" /><path d="M12 9v4m0 4h.01" /></>,
    menu: <><path d="M4 6h16M4 12h16M4 18h16" /></>,
    close: <><path d="m6 6 12 12M18 6 6 18" /></>,
    store: <><path d="M3 11h18v10H3zM2 11l2.2-7h15.6L22 11M8 11v3a3 3 0 0 0 6 0v-3m0 0v3a3 3 0 0 0 6 0v-3" /></>,
    clock: <><circle cx="12" cy="12" r="9" /><path d="M12 7v5l3 2" /></>,
    arrow: <><path d="M5 12h14m-6-6 6 6-6 6" /></>,
};
function AppIcon({ name, size = 20, className = "" }) {
    return <svg className={className} width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{iconPaths[name] || iconPaths.products}</svg>;
}

function RevenueChart({ items }) {
    const [active, setActive] = useState(null);
    const width = 760, height = 235;
    const pad = { top: 18, right: 18, bottom: 32, left: 72 };
    const chartWidth = width - pad.left - pad.right;
    const chartHeight = height - pad.top - pad.bottom;
    const max = Math.max(1, ...items.map((item) => Number(item.revenue) || 0));
    const points = items.map((item, index) => ({
        ...item,
        x: pad.left + (index / Math.max(1, items.length - 1)) * chartWidth,
        y: pad.top + (1 - (Number(item.revenue) || 0) / max) * chartHeight,
    }));
    const line = points.reduce((path, point, index) => {
        if (!index) return "M " + point.x + " " + point.y;
        const previous = points[index - 1];
        const middle = (previous.x + point.x) / 2;
        return path + " C " + middle + " " + previous.y + ", " + middle + " " + point.y + ", " + point.x + " " + point.y;
    }, "");
    const area = line + " L " + (pad.left + chartWidth) + " " + (pad.top + chartHeight) + " L " + pad.left + " " + (pad.top + chartHeight) + " Z";
    const ticks = [0, 0.25, 0.5, 0.75, 1];
    const activePoint = active === null ? null : points[active];
    const compactUsd = (amount) => new Intl.NumberFormat("en-US", {
        style: "currency", currency: "USD", notation: "compact", maximumFractionDigits: 1,
    }).format(amount);
    const tipX = activePoint ? Math.min(width - 136, Math.max(pad.left, activePoint.x - 62)) : 0;
    const tipY = activePoint ? Math.max(2, activePoint.y - 54) : 0;
    return (
        <div className="dashboard-chart-wrap">
            <svg className="dashboard-line-chart" viewBox={"0 0 " + width + " " + height} role="img" aria-label="Monthly sales revenue from January to December">
                <defs><linearGradient id="revenue-fill" x1="0" x2="0" y1="0" y2="1"><stop offset="0%" stopColor="#31a356" stopOpacity="0.3" /><stop offset="100%" stopColor="#31a356" stopOpacity="0.02" /></linearGradient></defs>
                {ticks.map((tick) => {
                    const y = pad.top + chartHeight * (1 - tick);
                    return <g key={tick} className="dashboard-chart-gridline"><line x1={pad.left} x2={width - pad.right} y1={y} y2={y} /><text x={pad.left - 10} y={y + 4} textAnchor="end">{compactUsd(max * tick)}</text></g>;
                })}
                <path d={area} className="dashboard-chart-area" />
                <path d={line} className="dashboard-chart-line" />
                {points.map((point, index) => (
                    <g key={point.month}>
                        <circle className={"dashboard-chart-point " + (active === index ? "is-active" : "")} cx={point.x} cy={point.y} r={active === index ? 5.5 : 4} tabIndex="0" onMouseEnter={() => setActive(index)} onMouseLeave={() => setActive(null)} onFocus={() => setActive(index)} onBlur={() => setActive(null)}>
                            <title>{point.label + ": " + money(point.revenue)}</title>
                        </circle>
                        <text className="dashboard-chart-label" x={point.x} y={height - 8} textAnchor="middle">{point.label}</text>
                    </g>
                ))}
                {activePoint && <g className="dashboard-chart-tooltip" pointerEvents="none"><rect x={tipX} y={tipY} width="126" height="43" rx="9" /><text x={tipX + 12} y={tipY + 17} className="tooltip-month">{activePoint.label} {new Date().getFullYear()}</text><text x={tipX + 12} y={tipY + 34} className="tooltip-value">{money(activePoint.revenue)}</text></g>}
            </svg>
        </div>
    );
}

function DailySalesChart({ items }) {
    const [active, setActive] = useState(null);
    const width = 520, height = 235;
    const pad = { top: 18, right: 8, bottom: 32, left: 60 };
    const chartWidth = width - pad.left - pad.right;
    const chartHeight = height - pad.top - pad.bottom;
    const max = Math.max(1, ...items.map((item) => Number(item.revenue) || 0));
    const barWidth = Math.min(34, (chartWidth / Math.max(items.length, 1)) * 0.48);
    const points = items.map((item, index) => {
        const value = Number(item.revenue) || 0;
        const barHeight = value ? Math.max(3, (value / max) * chartHeight) : 0;
        return { ...item, value, x: pad.left + ((index + 0.5) / Math.max(items.length, 1)) * chartWidth, y: pad.top + chartHeight - barHeight, barHeight };
    });
    const ticks = [0, 0.25, 0.5, 0.75, 1];
    const point = active === null ? null : points[active];
    return (
        <div className="dashboard-chart-wrap">
            <svg className="dashboard-bar-chart" viewBox={"0 0 " + width + " " + height} role="img" aria-label="Daily sales for the last seven days">
                {ticks.map((tick) => {
                    const y = pad.top + chartHeight * (1 - tick);
                    return <g key={tick} className="dashboard-chart-gridline"><line x1={pad.left} x2={width - pad.right} y1={y} y2={y} /><text x={pad.left - 9} y={y + 4} textAnchor="end">{money(max * tick)}</text></g>;
                })}
                {points.map((item, index) => (
                    <g key={item.date}>
                        <rect className={"dashboard-daily-bar " + (active === index ? "is-active" : "") + (item.value === max ? " peak" : "")} x={item.x - barWidth / 2} y={item.y} width={barWidth} height={item.barHeight} rx="5" tabIndex="0" onMouseEnter={() => setActive(index)} onMouseLeave={() => setActive(null)} onFocus={() => setActive(index)} onBlur={() => setActive(null)}>
                            <title>{item.label + ": " + money(item.value)}</title>
                        </rect>
                        <text className="dashboard-chart-label" x={item.x} y={height - 8} textAnchor="middle">{item.label}</text>
                    </g>
                ))}
                {point && <g className="dashboard-chart-tooltip" pointerEvents="none" transform={"translate(" + Math.min(width - 124, Math.max(pad.left, point.x - 52)) + ", " + Math.max(1, point.y - 50) + ")"}><rect width="116" height="42" rx="9" /><text x="11" y="17" className="tooltip-month">{point.label}</text><text x="11" y="33" className="tooltip-value">{money(point.value)}</text></g>}
            </svg>
        </div>
    );
}

function Dashboard({ user, onToggleSidebar }) {
    const [data, setData] = useState(null);
    const [error, setError] = useState("");
    const [query, setQuery] = useState("");
    const [searching, setSearching] = useState(false);
    const [searchResults, setSearchResults] = useState(null);
    const [searchError, setSearchError] = useState("");
    const navigate = useNavigate();
    const { language } = useLanguage();
    useEffect(() => {
        api.get("/dashboard").then((response) => setData(response.data)).catch((e) => setError(errorText(e)));
    }, []);
    useEffect(() => {
        const handleShortcut = (event) => {
            if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === "k") {
                event.preventDefault();
                document.querySelector(".dashboard-search-input")?.focus();
            }
        };
        window.addEventListener("keydown", handleShortcut);
        return () => window.removeEventListener("keydown", handleShortcut);
    }, []);
    const runSearch = async (event) => {
        event.preventDefault();
        const term = query.trim();
        if (!term) {
            setSearchResults(null);
            return;
        }
        setSearching(true);
        setSearchError("");
        try {
            const [products, customers, sales] = await Promise.all([
                api.get("/products", { params: { search: term, per_page: 4 } }),
                api.get("/customers", { params: { search: term, per_page: 4 } }),
                api.get("/sales", { params: { search: term, per_page: 4 } }),
            ]);
            setSearchResults([
                { title: "Products", path: "/products", items: (products.data.data || []).map((item) => ({ label: item.product_name, detail: item.barcode || item.category?.category_name || "Product" })) },
                { title: "Customers", path: "/customers", items: (customers.data.data || []).map((item) => ({ label: item.customer_name, detail: item.phone || item.email || "Customer" })) },
                { title: "Transactions", path: "/sales", items: (sales.data.data || []).map((item) => ({ label: item.invoice_number, detail: (item.customer?.customer_name || "Walk-in customer") + " · " + money(item.total_amount, item.currency) })) },
            ]);
        } catch (searchFailure) {
            setSearchError(errorText(searchFailure));
            setSearchResults([]);
        } finally {
            setSearching(false);
        }
    };
    if (error) return <><Heading eyebrow="STORE OVERVIEW" title="Good day" description="Your live store snapshot." /><ErrorMessage>{error}</ErrorMessage></>;
    if (!data) return <Loading />;

    const stats = data.stats;
    const formatter = new Intl.DateTimeFormat(language === "km" ? "km-KH" : "en-US", {
        month: "short", day: "numeric", year: "numeric", hour: "numeric", minute: "2-digit",
    });
    const cardData = [
        { label: "Sales today", value: money(stats.sales_today), detail: stats.transactions_today + " transactions", icon: "cart", tint: "green" },
        { label: "Sales this month", value: money(stats.sales_month), detail: <><b>{stats.completed_sales_month}</b> Completed sales</>, icon: "calendar", tint: "rose" },
        { label: "Inventory value", value: money(stats.inventory_value), detail: "At cost price", icon: "inventory", tint: "orange" },
        { label: "Products", value: stats.products, detail: stats.low_stock + " low · " + stats.out_of_stock + " out", icon: "products", tint: "purple" },
    ];
    const summaryData = [
        { label: "Categories", value: stats.categories, icon: "categories" },
        { label: "Customers", value: stats.customers, icon: "customers" },
        { label: "Suppliers", value: stats.suppliers, icon: "suppliers" },
        { label: "Employees", value: stats.employees, icon: "employees" },
    ];
    const searchGroups = searchResults || [];
    return (
        <Translate>
            <div className="dashboard-screen">
                <header className="dashboard-header">
                    <button className="dashboard-menu-toggle" type="button" onClick={onToggleSidebar} aria-label="Open navigation menu"><AppIcon name="menu" size={21} /></button>
                    <div className="dashboard-breadcrumb"><span>MiniMart</span><i>/</i><b>Overview</b></div>
                    <div className="dashboard-actions">
                        <div className="dashboard-search-area">
                            <form className="dashboard-search" onSubmit={runSearch} role="search">
                                <AppIcon name="search" size={22} />
                                <input className="dashboard-search-input" type="search" value={query} onChange={(event) => setQuery(event.target.value)} onFocus={() => setSearchError("")} placeholder="Search products, customers, or transactions..." aria-label="Search products, customers, or transactions" />
                                <kbd><span>Ctrl</span><span>+</span><span>K</span></kbd>
                                <button type="submit" aria-label="Search" disabled={searching}>{searching ? <span className="search-spinner" /> : <AppIcon name="arrow" size={18} />}</button>
                            </form>
                            {(searchResults || searchError) && (
                                <div className="dashboard-search-results">
                                    {searchError ? <p className="dashboard-search-empty">{searchError}</p> : searchGroups.every((group) => !group.items.length) ? <p className="dashboard-search-empty">No matching records found.</p> : searchGroups.filter((group) => group.items.length).map((group) => (
                                        <div className="dashboard-search-group" key={group.title}>
                                            <b>{group.title}</b>
                                            {group.items.map((item, index) => (
                                                <button type="button" key={item.label + "-" + index} onClick={() => { setSearchResults(null); navigate(group.path); }}>
                                                    <span>{item.label}<small>{item.detail}</small></span><AppIcon name="arrow" size={16} />
                                                </button>
                                            ))}
                                        </div>
                                    ))}
                                </div>
                            )}
                        </div>
                        <Link className="dashboard-notifications" to="/inventory" title="View stock alerts" aria-label={(stats.low_stock + stats.out_of_stock) + " stock alerts"}>
                            <AppIcon name="bell" size={22} />
                            {(stats.low_stock + stats.out_of_stock) > 0 && <i>{stats.low_stock + stats.out_of_stock}</i>}
                        </Link>
                        <LanguageSwitch className="dashboard-language-switch" /><Link to="/profile" className="dashboard-user-menu" title={user?.full_name || "Profile"}><span className="dashboard-user-avatar">{user?.full_name?.slice(0, 1)?.toUpperCase() || "M"}</span><span className="dashboard-profile-copy"><b>{user?.full_name || "Administrator"}</b><small>{user?.role || "Admin"}</small></span><span className="dashboard-profile-chevron">⌄</span></Link>
                        <Link className="dashboard-pos-button" to="/pos"><AppIcon name="store" size={19} /><span>Open point of sale</span><AppIcon name="arrow" size={17} /></Link>
                    </div>
                </header>
                <section className="dashboard-intro">
                    <h1>Good day</h1>
                    <p>A live snapshot of how your store is doing.</p>
                </section>

                <section className="dashboard-kpis" aria-label="Store performance summary">
                    {cardData.map((card) => (
                        <article className={"dashboard-kpi " + card.tint} key={card.label}>
                            <span className="dashboard-kpi-icon"><AppIcon name={card.icon} size={24} /></span>
                            <div className="dashboard-kpi-copy"><small>{card.label}</small><strong>{card.value}</strong><span>{card.detail}</span></div>
                            <span className="dashboard-kpi-trend" aria-hidden="true">↗</span>
                        </article>
                    ))}
                </section>

                <section className="dashboard-chart-grid" aria-label="Sales analytics">
                    <article className="dashboard-panel dashboard-revenue-panel">
                        <div className="dashboard-panel-heading">
                            <div className="dashboard-panel-title"><span className="dashboard-panel-icon"><AppIcon name="reports" size={23} /></span><div><h2>Revenue</h2><p>Monthly sales this year (USD)</p></div></div>
                            <span className="dashboard-year"><AppIcon name="calendar" size={18} />{new Date().getFullYear()} <span>⌄</span></span>
                        </div>
                        <RevenueChart items={data.revenue_chart} />
                    </article>
                    <article className="dashboard-panel dashboard-daily-panel">
                        <div className="dashboard-panel-heading">
                            <div className="dashboard-panel-title"><span className="dashboard-panel-icon"><AppIcon name="sales" size={23} /></span><div><h2>Daily sales</h2><p>Last seven days · USD</p></div></div>
                            <Link to="/sales">View sales <AppIcon name="arrow" size={15} /></Link>
                        </div>
                        <DailySalesChart items={data.sales_chart} />
                    </article>
                </section>

                <section className="dashboard-content-grid">
                    <article className="dashboard-panel dashboard-transactions">
                        <div className="dashboard-panel-heading">
                            <div className="dashboard-panel-title"><span className="dashboard-panel-icon"><AppIcon name="payments" size={23} /></span><div><h2>Recent transactions</h2><p>Latest sales from your store</p></div></div>
                            <Link to="/sales">See all <AppIcon name="arrow" size={15} /></Link>
                        </div>
                        <div className="dashboard-table-scroll">
                            <table className="dashboard-table">
                                <thead><tr><th>Invoice / Ref</th><th>Customer</th><th>Total</th><th>Time</th><th>Cashier</th><th>Status</th></tr></thead>
                                <tbody>
                                    {data.recent_sales.length ? data.recent_sales.map((sale) => (
                                        <tr key={sale.sale_id}>
                                            <td><span className="dashboard-invoice">{sale.invoice_number}</span></td>
                                            <td><span className="dashboard-customer"><i>{(sale.customer?.customer_name || "W").slice(0, 1).toUpperCase()}</i><b>{sale.customer?.customer_name || "Walk-in customer"}</b></span></td>
                                            <td><b className="dashboard-total">{money(sale.total_amount, sale.currency)}</b></td>
                                            <td><span className="dashboard-time"><AppIcon name="clock" size={14} />{sale.sale_date ? formatter.format(new Date(sale.sale_date)) : "—"}</span></td>
                                            <td>{sale.user?.full_name || "—"}</td>
                                            <td><span className={"dashboard-status " + String(sale.status || "completed").toLowerCase()}>{sale.status || "Completed"}</span></td>
                                        </tr>
                                    )) : <tr><td colSpan="6"><div className="dashboard-empty">No transactions yet. Your first sale will appear here.</div></td></tr>}
                                </tbody>
                            </table>
                        </div>
                    </article>

                    <article className="dashboard-panel dashboard-stock-panel">
                        <div className="dashboard-panel-heading">
                            <div className="dashboard-panel-title"><span className="dashboard-panel-icon warning"><AppIcon name="alert" size={23} /></span><div><h2>Stock to watch</h2><p>At or below minimum stock</p></div></div>
                            <Link to="/inventory">Inventory <AppIcon name="arrow" size={15} /></Link>
                        </div>
                        <div className="dashboard-stock-table">
                            <div className="dashboard-stock-head"><span>Product</span><span>Category</span><span>Stock</span><span>Min</span><span>Status</span></div>
                            {data.low_stock_products.length ? data.low_stock_products.map((product) => {
                                const stock = Number(product.stock_quantity) || 0;
                                const minimum = Number(product.minimum_stock) || 0;
                                const status = stock <= 0 ? "out" : stock <= Math.max(1, Math.floor(minimum / 2)) ? "critical" : "low";
                                const icon = /banana|apple|orange|mango|potato|tomato|carrot|cucumber/i.test(product.product_name) ? "🍌" : "📦";
                                return <div className="dashboard-stock-row" key={product.product_id}>
                                    <span className="dashboard-stock-product"><i>{icon}</i><b>{product.product_name}</b></span>
                                    <span className="dashboard-category-name">{product.category?.category_name || product.unit}</span>
                                    <b>{stock} {product.unit}</b><span>{minimum}</span>
                                    <span className={"dashboard-stock-status " + status}>{status === "out" ? "Out of stock" : status === "critical" ? "Critical" : "Low stock"}</span>
                                </div>;
                            }) : <div className="dashboard-empty">No products are at or below their minimum stock level.</div>}
                        </div>
                    </article>
                </section>

                <section className="dashboard-summary" aria-label="Store totals">
                    {summaryData.map((item) => <article className="dashboard-summary-card" key={item.label}><span><AppIcon name={item.icon} size={25} /></span><div><strong>{item.value}</strong><small>{item.label}</small></div></article>)}
                </section>
            </div>
        </Translate>
    );
}
const resources = {
    products: {
        title: "Products",
        group: "CATALOG",
        search: "Search product name or barcode",
        fields: [
            ["product_name", "Product name", "text", true],
            ["barcode", "Barcode"],
            ["category_id", "Category", "category", true],
            ["description", "Description", "textarea"],
            ["cost_price", "Cost price (USD)", "number", true],
            ["selling_price", "Selling price (USD)", "number", true],
            ["stock_quantity", "Opening stock", "number"],
            ["minimum_stock", "Low stock threshold", "number"],
            ["unit", "Unit", "text", true],
            ["status", "Status", "status"],
        ],
        columns: [
            ["product_name", "Product"],
            ["barcode", "Barcode"],
            ["category.category_name", "Category"],
            ["selling_price", "Price"],
            ["stock_quantity", "In stock"],
            ["status", "Status"],
        ],
    },
    categories: {
        title: "Categories",
        group: "CATALOG",
        search: "Search categories",
        fields: [
            ["category_name", "Category name", "text", true],
            ["description", "Description", "textarea"],
        ],
        columns: [
            ["category_name", "Category"],
            ["description", "Description"],
            ["products_count", "Products"],
        ],
    },
    suppliers: {
        title: "Suppliers",
        group: "OPERATIONS",
        search: "Search suppliers",
        fields: [
            ["supplier_name", "Supplier name", "text", true],
            ["contact_person", "Contact person"],
            ["phone", "Phone"],
            ["email", "Email", "email"],
            ["address", "Address", "textarea"],
        ],
        columns: [
            ["supplier_name", "Supplier"],
            ["contact_person", "Contact"],
            ["phone", "Phone"],
            ["email", "Email"],
            ["address", "Address"],
        ],
    },
    customers: {
        title: "Customers",
        group: "RELATIONSHIPS",
        search: "Search customers",
        fields: [
            ["customer_name", "Customer name", "text", true],
            ["phone", "Phone"],
            ["email", "Email", "email"],
            ["address", "Address", "textarea"],
        ],
        columns: [
            ["customer_name", "Customer"],
            ["phone", "Phone"],
            ["email", "Email"],
            ["address", "Address"],
        ],
    },
    employees: {
        title: "Employees",
        group: "ADMINISTRATION",
        search: "Search employees",
        fields: [
            ["full_name", "Full name", "text", true],
            ["username", "Username", "text", true],
            ["email", "Email", "email"],
            ["phone", "Phone"],
            ["role_id", "Role", "role", true],
            ["status", "Account status", "status"],
            ["password", "Password", "password", true],
        ],
        columns: [
            ["full_name", "Employee"],
            ["username", "Username"],
            ["role.role_name", "Role"],
            ["phone", "Phone"],
            ["status", "Status"],
        ],
    },
};

function ResourcePage({ name, user, notify }) {
    const { t } = useLanguage();
    const config = resources[name];
    const idKey = {
        products: "product_id",
        categories: "category_id",
        suppliers: "supplier_id",
        customers: "customer_id",
        employees: "user_id",
    }[name];
    const canManage =
        name === "employees"
            ? admin(user)
            : name === "customers"
              ? manager(user)
              : manager(user);
    const canAdd =
        canManage || (name === "customers" && role(user) === "cashier");
    const [rows, setRows] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");
    const [search, setSearch] = useState("");
    const [page, setPage] = useState(1);
    const [pages, setPages] = useState(1);
    const [editor, setEditor] = useState(undefined);
    const [form, setForm] = useState({});
    const [options, setOptions] = useState({ categories: [], roles: [] });
    const [history, setHistory] = useState(null);
    const load = useCallback(async () => {
        setLoading(true);
        setError("");
        try {
            const response = await api.get(`/${name}`, {
                params: { search, page, per_page: 20 },
            });
            setRows(response.data.data || []);
            setPages(response.data.last_page || 1);
        } catch (e) {
            setError(errorText(e));
        } finally {
            setLoading(false);
        }
    }, [name, search, page]);
    useEffect(() => {
        const timeout = setTimeout(load, 180);
        return () => clearTimeout(timeout);
    }, [load]);
    useEffect(() => {
        Promise.all([
            name === "products"
                ? api.get("/categories", { params: { per_page: 100 } })
                : Promise.resolve(null),
            name === "employees"
                ? api.get("/employees/roles")
                : Promise.resolve(null),
        ])
            .then(([cat, roleResponse]) =>
                setOptions({
                    categories: cat?.data?.data || [],
                    roles: roleResponse?.data?.data || [],
                }),
            )
            .catch(() => {});
    }, [name]);
    const open = (record = null) => {
        setEditor(record);
        setForm(
            record
                ? {
                      ...record,
                      category_id: record.category_id || "",
                      role_id: record.role_id || "",
                      password: "",
                  }
                : Object.fromEntries(
                      config.fields.map(([key, , type]) => [
                          key,
                          type === "status"
                              ? "active"
                              : key === "unit"
                                ? "piece"
                                : "",
                      ]),
                  ),
        );
        setError("");
    };
    const save = async (event) => {
        event.preventDefault();
        const body = { ...form };
        [
            "created_at",
            "updated_at",
            "category",
            "role",
            "products_count",
        ].forEach((key) => delete body[key]);
        if (body.category_id) body.category_id = Number(body.category_id);
        if (body.role_id) body.role_id = Number(body.role_id);
        if (name === "employees" && editor && !body.password)
            delete body.password;
        try {
            if (editor) await api.put(`/${name}/${editor[idKey]}`, body);
            else await api.post(`/${name}`, body);
            setEditor(undefined);
            notify(`${config.title.slice(0, -1)} saved.`);
            load();
        } catch (e) {
            setError(errorText(e));
        }
    };
    const remove = async (record) => {
        const display =
            record.product_name ||
            record.category_name ||
            record.supplier_name ||
            record.customer_name ||
            record.full_name;
        if (!window.confirm(t(`Deactivate or delete ${display}?`))) return;
        try {
            await api.delete(`/${name}/${record[idKey]}`);
            notify("Record updated.");
            load();
        } catch (e) {
            notify(errorText(e), "error");
        }
    };
    const optionsFor = (type) =>
        type === "category"
            ? options.categories.map((item) => [
                  item.category_id,
                  item.category_name,
              ])
            : options.roles.map((item) => [item.role_id, item.role_name]);
    const viewRelated = async (record) => {
        const kind =
            name === "categories"
                ? "products"
                : name === "suppliers"
                  ? "purchases"
                  : "sales";
        try {
            const response = await api.get(`/${name}/${record[idKey]}/${kind}`);
            setHistory({
                kind,
                title: `${record.category_name || record.supplier_name || record.customer_name} · ${kind}`,
                rows: response.data.data?.data || [],
            });
        } catch (e) {
            notify(errorText(e), "error");
        }
    };
    return (
        <Translate>
            <>
                <Heading
                    eyebrow={config.group}
                    title={config.title}
                    description={
                        name === "products"
                            ? "Manage product information, pricing, and availability."
                            : `Manage ${config.title.toLowerCase()} for your store.`
                    }
                    action={
                        canAdd && (
                            <Button className="primary" onClick={() => open()}>
                                ＋ Add {config.title.slice(0, -1)}
                            </Button>
                        )
                    }
                />
                <div className="panel table-panel">
                    <div className="table-toolbar">
                        <Search
                            value={search}
                            onChange={(value) => {
                                setSearch(value);
                                setPage(1);
                            }}
                            placeholder={config.search}
                        />
                        <span className="muted">{rows.length} shown</span>
                    </div>
                    <ErrorMessage>{error}</ErrorMessage>
                    {loading ? (
                        <Loading />
                    ) : rows.length ? (
                        <>
                            <div className="table-scroll">
                                <table>
                                    <thead>
                                        <tr>
                                            {config.columns.map(([, label]) => (
                                                <th key={label}>{label}</th>
                                            ))}
                                            {(canManage ||
                                                (name === "customers" &&
                                                    manager(user))) && (
                                                <th>Actions</th>
                                            )}
                                        </tr>
                                    </thead>
                                    <tbody>
                                        {rows.map((record) => (
                                            <tr key={record[idKey]}>
                                                {config.columns.map(([key]) => (
                                                    <td key={key}>
                                                        {key ===
                                                        "selling_price" ? (
                                                            money(
                                                                pathValue(
                                                                    record,
                                                                    key,
                                                                ),
                                                            )
                                                        ) : key === "status" ? (
                                                            <span
                                                                className={`status-pill ${record.status === "active" ? "positive" : "muted"}`}
                                                            >
                                                                {record.status}
                                                            </span>
                                                        ) : (
                                                            (pathValue(
                                                                record,
                                                                key,
                                                            ) ?? "—")
                                                        )}
                                                    </td>
                                                ))}
                                                {(canManage ||
                                                    (name === "customers" &&
                                                        manager(user))) && (
                                                    <td className="row-actions">
                                                        {[
                                                            "categories",
                                                            "suppliers",
                                                            "customers",
                                                        ].includes(name) && (
                                                            <button
                                                                className="text-action"
                                                                onClick={() =>
                                                                    viewRelated(
                                                                        record,
                                                                    )
                                                                }
                                                            >
                                                                History
                                                            </button>
                                                        )}
                                                        {canManage && (
                                                            <>
                                                                <button
                                                                    className="text-action"
                                                                    onClick={() =>
                                                                        open(
                                                                            record,
                                                                        )
                                                                    }
                                                                >
                                                                    Edit
                                                                </button>
                                                                <button
                                                                    className="text-action danger-text"
                                                                    onClick={() =>
                                                                        remove(
                                                                            record,
                                                                        )
                                                                    }
                                                                >
                                                                    {[
                                                                        "products",
                                                                        "employees",
                                                                    ].includes(
                                                                        name,
                                                                    )
                                                                        ? "Deactivate"
                                                                        : "Delete"}
                                                                </button>
                                                            </>
                                                        )}
                                                    </td>
                                                )}
                                            </tr>
                                        ))}
                                    </tbody>
                                </table>
                            </div>
                            <Pagination
                                page={page}
                                pages={pages}
                                setPage={setPage}
                            />
                        </>
                    ) : (
                        <Empty
                            title={
                                search
                                    ? "No results found"
                                    : `No ${config.title.toLowerCase()} yet`
                            }
                            detail={
                                search
                                    ? "Try a different search."
                                    : "Add the first record to get started."
                            }
                        />
                    )}
                </div>
                {editor !== undefined && (
                    <Modal
                        title={`${editor ? "Edit" : "Add"} ${config.title.slice(0, -1)}`}
                        close={() => setEditor(undefined)}
                    >
                        <form className="form-grid" onSubmit={save}>
                            {config.fields
                                .filter(
                                    ([key]) =>
                                        !(
                                            name === "employees" &&
                                            editor &&
                                            key === "password"
                                        ) &&
                                        !(
                                            name === "products" &&
                                            editor &&
                                            key === "stock_quantity"
                                        ),
                                )
                                .map(
                                    ([key, label, type = "text", required]) => (
                                        <label
                                            className={
                                                type === "textarea"
                                                    ? "full-span"
                                                    : ""
                                            }
                                            key={key}
                                        >
                                            {label}
                                            {type === "category" ||
                                            type === "role" ? (
                                                <select
                                                    required={required}
                                                    value={form[key] ?? ""}
                                                    onChange={(e) =>
                                                        setForm({
                                                            ...form,
                                                            [key]: e.target
                                                                .value,
                                                        })
                                                    }
                                                >
                                                    <option value="">
                                                        Choose…
                                                    </option>
                                                    {optionsFor(type).map(
                                                        ([id, text]) => (
                                                            <option
                                                                value={id}
                                                                key={id}
                                                            >
                                                                {text}
                                                            </option>
                                                        ),
                                                    )}
                                                </select>
                                            ) : type === "status" ? (
                                                <select
                                                    value={
                                                        form[key] || "active"
                                                    }
                                                    onChange={(e) =>
                                                        setForm({
                                                            ...form,
                                                            [key]: e.target
                                                                .value,
                                                        })
                                                    }
                                                >
                                                    <option value="active">
                                                        Active
                                                    </option>
                                                    <option value="inactive">
                                                        Inactive
                                                    </option>
                                                </select>
                                            ) : type === "textarea" ? (
                                                <textarea
                                                    rows="3"
                                                    value={form[key] ?? ""}
                                                    onChange={(e) =>
                                                        setForm({
                                                            ...form,
                                                            [key]: e.target
                                                                .value,
                                                        })
                                                    }
                                                />
                                            ) : (
                                                <input
                                                    type={type}
                                                    min={
                                                        type === "number"
                                                            ? "0"
                                                            : undefined
                                                    }
                                                    step={
                                                        [
                                                            "stock_quantity",
                                                            "minimum_stock",
                                                        ].includes(key)
                                                            ? "0.001"
                                                            : type === "number"
                                                              ? "0.01"
                                                              : undefined
                                                    }
                                                    required={
                                                        required &&
                                                        !(
                                                            name ===
                                                                "employees" &&
                                                            editor &&
                                                            key === "password"
                                                        )
                                                    }
                                                    value={form[key] ?? ""}
                                                    onChange={(e) =>
                                                        setForm({
                                                            ...form,
                                                            [key]: e.target
                                                                .value,
                                                        })
                                                    }
                                                />
                                            )}
                                        </label>
                                    ),
                                )}
                            {name === "employees" && editor && (
                                <p className="full-span form-note">
                                    Leave password empty to keep the current
                                    password.
                                </p>
                            )}
                            {name === "products" && editor && (
                                <p className="full-span form-note">
                                    Use the Inventory page to adjust stock
                                    levels.
                                </p>
                            )}
                            <ErrorMessage>{error}</ErrorMessage>
                            <div className="modal-actions full-span">
                                <Button
                                    className="secondary"
                                    type="button"
                                    onClick={() => setEditor(undefined)}
                                >
                                    Cancel
                                </Button>
                                <Button className="primary">
                                    Save changes
                                </Button>
                            </div>
                        </form>
                    </Modal>
                )}
                {history && (
                    <HistoryModal
                        history={history}
                        close={() => setHistory(null)}
                    />
                )}
            </>
        </Translate>
    );
}

function HistoryModal({ history, close }) {
    const columns =
        history.kind === "products"
            ? [
                  ["product_name", "Product"],
                  ["barcode", "Barcode"],
                  ["stock_quantity", "Stock"],
                  ["selling_price", "Price"],
              ]
            : history.kind === "purchases"
              ? [
                    ["purchase_id", "Purchase"],
                    ["purchase_date", "Date"],
                    ["total_amount", "Total"],
                    ["currency", "Currency"],
                    ["status", "Status"],
                ]
              : [
                    ["invoice_number", "Invoice"],
                    ["sale_date", "Date"],
                    ["user.full_name", "Cashier"],
                    ["total_amount", "Total"],
                    ["currency", "Currency"],
                ];
    return (
        <Modal title={history.title} close={close} wide>
            {history.rows.length ? (
                <div className="table-scroll">
                    <table>
                        <thead>
                            <tr>
                                {columns.map(([, label]) => (
                                    <th key={label}>{label}</th>
                                ))}
                            </tr>
                        </thead>
                        <tbody>
                            {history.rows.map((row) => (
                                <tr
                                    key={
                                        row.product_id ||
                                        row.purchase_id ||
                                        row.sale_id
                                    }
                                >
                                    {columns.map(([key, label]) => (
                                        <td key={label}>
                                            {key.includes("amount") ||
                                            key === "selling_price"
                                                ? money(
                                                      pathValue(row, key),
                                                      row.currency || "USD",
                                                  )
                                                : key.endsWith("date")
                                                  ? new Date(
                                                        pathValue(row, key),
                                                    ).toLocaleDateString(
                                                        appLocale(),
                                                    )
                                                  : (pathValue(row, key) ??
                                                    "-")}
                                        </td>
                                    ))}
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>
            ) : (
                <Empty
                    title="No history yet"
                    detail="Related records will appear here."
                />
            )}
            <div className="modal-actions">
                <Button className="secondary" onClick={close}>
                    Close
                </Button>
            </div>
        </Modal>
    );
}
function Pos({ user, notify }) {
    const [products, setProducts] = useState([]);
    const [categories, setCategories] = useState([]);
    const [customers, setCustomers] = useState([]);
    const [search, setSearch] = useState("");
    const [category, setCategory] = useState("");
    const [catalogView, setCatalogView] = useState("grid");
    const [catalogPage, setCatalogPage] = useState(1);
    const [productLoading, setProductLoading] = useState(true);
    const [cart, setCart] = useState([]);
    const [customer, setCustomer] = useState("");
    const [currency, setCurrency] = useState("USD");
    const [rate, setRate] = useState(4000);
    const [taxRate, setTaxRate] = useState(0);
    const [payments, setPayments] = useState([
        { id: crypto.randomUUID(), payment_method: "cash", amount: "" },
    ]);
    const [discount, setDiscount] = useState("0");
    const [receipt, setReceipt] = useState(null);
    const [lastReceipt, setLastReceipt] = useState(null);
    const [cardApprovalKey, setCardApprovalKey] = useState("");
    const [storeName, setStoreName] = useState("MiniMart");
    const [sessionNumber] = useState(() => `POS-${new Date().toISOString().slice(2, 10).replaceAll("-", "")}-${crypto.randomUUID().slice(0, 4).toUpperCase()}`);
    const [heldSales, setHeldSales] = useState(() => {
        try {
            const saved = JSON.parse(localStorage.getItem("minimart-held-sales") || "[]");
            return Array.isArray(saved) ? saved : [];
        } catch {
            return [];
        }
    });
    const [khqrPayment, setKhqrPayment] = useState(null);
    const [khqrQrImage, setKhqrQrImage] = useState("");
    const [khqrStatusError, setKhqrStatusError] = useState("");
    const [khqrNow, setKhqrNow] = useState(Date.now());
    const [khqrBusy, setKhqrBusy] = useState(false);
    const [khqrReceiptResult, setKhqrReceiptResult] = useState(null);
    const [busy, setBusy] = useState(false);
    const [error, setError] = useState("");
    const [key, setKey] = useState("");
    useEffect(() => {
        try {
            localStorage.setItem("minimart-held-sales", JSON.stringify(heldSales));
        } catch {
            notify("Held sales could not be saved in this browser.", "error");
        }
    }, [heldSales]);
    const load = useCallback(async () => {
        setProductLoading(true);
        try {
            const response = await api.get("/products", {
                params: {
                    search,
                    category_id: category || undefined,
                    status: "active",
                    per_page: 100,
                },
            });
            setProducts(response.data.data || []);
        } catch (e) {
            setError(errorText(e));
        } finally {
            setProductLoading(false);
        }
    }, [search, category]);
    useEffect(() => {
        const timer = setTimeout(load, 180);
        return () => clearTimeout(timer);
    }, [load]);
    useEffect(() => {
        setCatalogPage(1);
    }, [search, category]);
    useEffect(() => {
        api.get("/categories", { params: { per_page: 100 } })
            .then((r) => setCategories(r.data.data || []))
            .catch(() => {});
        api.get("/customers", { params: { per_page: 100 } })
            .then((r) => setCustomers(r.data.data || []))
            .catch(() => {});
    }, []);
    useEffect(() => {
        api.get("/store-info")
            .then((r) => {
                setCurrency(r.data.data.default_currency || "USD");
                setRate(Number(r.data.data.exchange_rate || 4000));
                setTaxRate(Number(r.data.data.tax_rate || 0));
                setStoreName(r.data.data.store_name || "MiniMart");
            })
            .catch(() => {});
    }, []);
    const add = (product) => {
        if (!product || product.status !== "active") {
            setError("This product is not active and cannot be sold.");
            return false;
        }
        if (Number(product.stock_quantity) <= 0) {
            setError(`${product.product_name} is out of stock.`);
            return false;
        }
        const current = cart.find((item) => item.product_id === product.product_id);
        if (current && Number(current.quantity) >= Number(product.stock_quantity)) {
            setError(`Only ${product.stock_quantity} ${product.unit || "units"} of ${product.product_name} are available.`);
            return false;
        }
        setError("");
        setCart((old) => {
            const line = old.find(
                (item) => item.product_id === product.product_id,
            );
            if (line)
                return old.map((item) =>
                    item.product_id === product.product_id
                        ? {
                              ...item,
                              quantity: Math.min(
                                  Number(item.stock_quantity),
                                  Number(item.quantity) + 1,
                              ),
                          }
                        : item,
                );
            return [
                ...old,
                {
                    ...product,
                    quantity: Math.min(1, Number(product.stock_quantity)),
                },
            ];
        });
        setKey("");
        return true;
    };
    const setQuantity = (productId, quantity) => {
        setKey("");
        const next =
            quantity === ""
                ? ""
                : Math.max(
                      0,
                      Math.min(
                          Number(
                              cart.find((item) => item.product_id === productId)
                                  ?.stock_quantity,
                          ),
                          Number(quantity) || 0,
                      ),
                  );
        setCart((old) =>
            old
                .map((item) =>
                    item.product_id === productId
                        ? { ...item, quantity: next }
                        : item,
                )
                .filter(
                    (item) => item.quantity === "" || Number(item.quantity) > 0,
                ),
        );
    };
    const factor = currency === "KHR" ? Number(rate || 4000) : 1;
    const subtotalUsd = cart.reduce(
        (sum, item) => sum + Number(item.selling_price) * Number(item.quantity),
        0,
    );
    const subtotal = subtotalUsd * factor;
    const discountValue = manager(user) ? Number(discount || 0) : 0;
    const taxValue = Math.max(0, subtotal - discountValue) * taxRate;
    const total = Math.max(0, subtotal - discountValue + taxValue);
    const effectivePayments = payments.map((payment, index) => ({
        ...payment,
        amount:
            (payment.payment_method === "khqr" ? total.toFixed(2) : payment.amount) ||
            (payments.length === 1 && index === 0 ? total.toFixed(2) : ""),
    }));
    const paymentReceived = effectivePayments.reduce(
        (sum, payment) => sum + Number(payment.amount || 0),
        0,
    );
    const paymentBalance = Math.max(0, total - paymentReceived);
    const paymentChange = Math.max(0, paymentReceived - total);
    let paymentPlanValid = total > 0;
    let remainingPayment = total;
    effectivePayments.forEach((payment, index) => {
        const paymentAmount = Number(payment.amount);
        if (
            !Number.isFinite(paymentAmount) ||
            paymentAmount <= 0 ||
            remainingPayment <= 0
        ) {
            paymentPlanValid = false;
            return;
        }
        if (paymentAmount > remainingPayment + 0.005) {
            if (
                payment.payment_method !== "cash" ||
                index !== payments.length - 1
            ) {
                paymentPlanValid = false;
            }
            remainingPayment = 0;
            return;
        }
        remainingPayment = Math.max(0, remainingPayment - paymentAmount);
    });
    if (remainingPayment > 0.005) paymentPlanValid = false;
    if (
        effectivePayments.some((payment) => payment.payment_method === "khqr") &&
        (effectivePayments.length !== 1 ||
            Math.abs(Number(effectivePayments[0]?.amount || 0) - total) > 0.005)
    ) {
        paymentPlanValid = false;
    }
    const hasCardPayment = effectivePayments.some((payment) => payment.payment_method === "card");
    const cardConfirmationKey = JSON.stringify([
        currency,
        total,
        effectivePayments.map((payment) => [payment.id, payment.payment_method, Number(payment.amount || 0)]),
    ]);
    const cardPaymentConfirmed = hasCardPayment && cardApprovalKey === cardConfirmationKey;
    useEffect(() => {
        setCardApprovalKey("");
    }, [cardConfirmationKey]);
    const khqrPayload = khqrPayment?.qr_payload || "";
    useEffect(() => {
        if (!khqrPayload) {
            setKhqrQrImage("");
            return;
        }
        let disposed = false;
        QRCode.toDataURL(khqrPayload, {
            width: 280,
            margin: 1,
            errorCorrectionLevel: "M",
            color: { dark: "#063b2c", light: "#ffffff" },
        })
            .then((image) => {
                if (!disposed) setKhqrQrImage(image);
            })
            .catch(() => {
                if (!disposed) setKhqrStatusError("Could not render this KHQR image.");
            });
        return () => {
            disposed = true;
        };
    }, [khqrPayload]);
    useEffect(() => {
        if (!khqrPayment) return undefined;
        const timer = setInterval(() => setKhqrNow(Date.now()), 1000);
        return () => clearInterval(timer);
    }, [khqrPayment]);
    const verifyKhqr = async (paymentId, showErrors = true) => {
        if (showErrors) setKhqrBusy(true);
        try {
            const response = await api.post(`/payments/${paymentId}/verify`);
            const result = response.data;
            setKhqrPayment((current) =>
                current?.payment_id === paymentId
                    ? { ...current, ...result.payment, sale_status: result.data?.status }
                    : current,
            );
            setKhqrStatusError("");
            if (result.status === "paid" && result.data?.status === "completed") {
                setCart([]);
                setPayments([
                    { id: crypto.randomUUID(), payment_method: "cash", amount: "" },
                ]);
                setDiscount("0");
                setCustomer("");
                setKey("");
                const paidReceipt = {
                    data: result.data,
                    receipt: { cash_received: [], change: 0, change_currency: result.data.currency },
                };
                setKhqrReceiptResult(paidReceipt);
                setLastReceipt(paidReceipt);
                notify("Payment successful.");
            } else if (result.status === "paid" && result.data?.status === "payment_review") {
                setCart([]);
                setPayments([
                    { id: crypto.randomUUID(), payment_method: "cash", amount: "" },
                ]);
                setDiscount("0");
                setCustomer("");
                setKey("");
                notify("Payment received. Stock needs manager review.", "error");
            }
            return result;
        } catch (e) {
            const message = errorText(e);
            if (showErrors) setKhqrStatusError(message);
            return null;
        } finally {
            if (showErrors) setKhqrBusy(false);
        }
    };
    useEffect(() => {
        if (!khqrPayment || khqrPayment.payment_status !== "pending") return undefined;
        let disposed = false;
        const check = async () => {
            try {
                const response = await api.post(`/payments/${khqrPayment.payment_id}/verify`);
                if (disposed) return;
                const result = response.data;
                setKhqrPayment((current) =>
                    current?.payment_id === khqrPayment.payment_id
                    ? { ...current, ...result.payment, sale_status: result.data?.status }
                        : current,
                );
                setKhqrStatusError("");
                if (result.status === "paid" && result.data?.status === "completed") {
                    setCart([]);
                    setPayments([
                        { id: crypto.randomUUID(), payment_method: "cash", amount: "" },
                    ]);
                    setDiscount("0");
                    setCustomer("");
                    setKey("");
                    const paidReceipt = {
                        data: result.data,
                        receipt: { cash_received: [], change: 0, change_currency: result.data.currency },
                    };
                    setKhqrReceiptResult(paidReceipt);
                    setLastReceipt(paidReceipt);
                    notify("Payment successful.");
                } else if (result.status === "paid" && result.data?.status === "payment_review") {
                    setCart([]);
                    setPayments([
                        { id: crypto.randomUUID(), payment_method: "cash", amount: "" },
                    ]);
                    setDiscount("0");
                    setCustomer("");
                    setKey("");
                    notify("Payment received. Stock needs manager review.", "error");
                }
            } catch (e) {
                if (!disposed) setKhqrStatusError(errorText(e));
            }
        };
        check();
        const timer = setInterval(check, 4000);
        return () => {
            disposed = true;
            clearInterval(timer);
        };
    }, [khqrPayment?.payment_id, khqrPayment?.payment_status]);
    const updatePayment = (id, field, value) => {
        setKey("");
        setPayments((current) =>
            current.map((payment) =>
                payment.id === id ? { ...payment, [field]: value } : payment,
            ),
        );
    };
    const addPayment = () => {
        if (payments.length >= 5) return;
        setKey("");
        setPayments((current) => {
            const normalized = current.map((payment, index) => ({
                ...payment,
                amount:
                    payment.amount ||
                    (current.length === 1 && index === 0
                        ? total.toFixed(2)
                        : ""),
            }));
            const received = normalized.reduce(
                (sum, payment) => sum + Number(payment.amount || 0),
                0,
            );
            const remaining = Math.max(0, total - received);
            return [
                ...normalized,
                {
                    id: crypto.randomUUID(),
                    payment_method: "cash",
                    amount: remaining > 0.005 ? remaining.toFixed(2) : "",
                },
            ];
        });
    };
    const removePayment = (id) => {
        setKey("");
        setPayments((current) =>
            current.filter((payment) => payment.id !== id),
        );
    };
    const catalogProducts = products;
    const catalogPageSize = 8;
    const catalogPageCount = Math.max(1, Math.ceil(catalogProducts.length / catalogPageSize));
    const currentCatalogPage = Math.min(catalogPage, catalogPageCount);
    const displayedProducts = catalogProducts.slice(
        (currentCatalogPage - 1) * catalogPageSize,
        currentCatalogPage * catalogPageSize,
    );
    const holdSale = () => {
        if (!cart.length) return;
        const heldSale = {
            id: crypto.randomUUID(),
            held_at: new Date().toISOString(),
            cart,
            customer,
            currency,
            rate,
            discount,
            payments,
        };
        setHeldSales((current) => [heldSale, ...current]);
        setCart([]);
        setPayments([{ id: crypto.randomUUID(), payment_method: "cash", amount: "" }]);
        setDiscount("0");
        setCustomer("");
        setKey("");
        notify("Sale held on this device.");
    };
    const resumeHeldSale = (id) => {
        if (cart.length) {
            setError("Clear or hold the current sale before resuming another one.");
            return;
        }
        const heldSale = heldSales.find((item) => item.id === id);
        if (!heldSale) return;
        setCart(heldSale.cart || []);
        setCustomer(heldSale.customer || "");
        setCurrency(heldSale.currency || "USD");
        setRate(heldSale.rate || 4000);
        setDiscount(heldSale.discount || "0");
        setPayments(heldSale.payments?.length ? heldSale.payments : [{ id: crypto.randomUUID(), payment_method: "cash", amount: "" }]);
        setHeldSales((current) => current.filter((item) => item.id !== id));
        setError("");
        setKey("");
        notify("Held sale restored.");
    };
    const checkout = async () => {
        if (!cart.length || busy || !paymentPlanValid || (hasCardPayment && !cardPaymentConfirmed)) return;
        setBusy(true);
        setError("");
        const requestKey = key || crypto.randomUUID();
        setKey(requestKey);
        try {
            const khqrOnly = payments.length === 1 && payments[0].payment_method === "khqr";
            const payload = {
                customer_id: customer || null,
                currency,
                exchange_rate: Number(rate),
                discount: discountValue,
                items: cart.map((item) => ({
                    product_id: item.product_id,
                    quantity: item.quantity,
                })),
            };
            const response = await api.post(
                khqrOnly ? "/sales/khqr" : "/sales",
                khqrOnly
                    ? payload
                    : {
                          ...payload,
                          payments: effectivePayments.map((payment) => ({
                              payment_method: payment.payment_method,
                              amount: Number(payment.amount),
                              currency,
                              terminal_approved: payment.payment_method === "card" && cardPaymentConfirmed,
                          })),
                      },
                { headers: { "Idempotency-Key": requestKey } },
            );
            if (khqrOnly) {
                setKhqrPayment({ ...response.data.payment, sale_status: response.data.data?.status });
                setKhqrReceiptResult(null);
                setKhqrStatusError("");
                setKey("");
                notify("KHQR payment created. Waiting for customer payment.");
            } else {
                setLastReceipt(response.data);
                setReceipt(response.data);
                setCart([]);
                setPayments([
                    { id: crypto.randomUUID(), payment_method: "cash", amount: "" },
                ]);
                setDiscount("0");
                setCustomer("");
                setKey("");
                notify("Sale completed successfully.");
            }
        } catch (e) {
            setError(errorText(e));
        } finally {
            setBusy(false);
        }
    };
    const retryKhqr = async () => {
        if (!khqrPayment || khqrBusy) return;
        setKhqrBusy(true);
        setKhqrStatusError("");
        try {
            const response = await api.post(`/payments/${khqrPayment.payment_id}/retry`);
            setKhqrPayment({ ...response.data.payment, sale_status: response.data.data?.status });
        } catch (e) {
            setKhqrStatusError(errorText(e));
        } finally {
            setKhqrBusy(false);
        }
    };
    const cancelKhqr = async () => {
        if (!khqrPayment || khqrBusy) return;
        setKhqrBusy(true);
        setKhqrStatusError("");
        try {
            const response = await api.post(`/payments/${khqrPayment.payment_id}/cancel`);
            if (response.data.status === "paid") {
                setKhqrPayment({ ...response.data.payment, sale_status: response.data.data?.status });
                if (["completed", "payment_review"].includes(response.data.data?.status)) {
                    if (response.data.data?.status === "completed") {
                        const paidReceipt = {
                            data: response.data.data,
                            receipt: { cash_received: [], change: 0, change_currency: response.data.data.currency },
                        };
                        setKhqrReceiptResult(paidReceipt);
                        setLastReceipt(paidReceipt);
                    }
                    setCart([]);
                    setPayments([
                        { id: crypto.randomUUID(), payment_method: "cash", amount: "" },
                    ]);
                    setDiscount("0");
                    setCustomer("");
                    setKey("");
                }
            } else {
                setKhqrPayment(null);
                setKey("");
            }
        } catch (e) {
            setKhqrStatusError(errorText(e));
        } finally {
            setKhqrBusy(false);
        }
    };
    const khqrSecondsLeft = khqrPayment?.expires_at
        ? Math.max(0, Math.ceil((new Date(khqrPayment.expires_at).getTime() - khqrNow) / 1000))
        : 0;
    const khqrTimeLabel = `${String(Math.floor(khqrSecondsLeft / 60)).padStart(2, "0")}:${String(khqrSecondsLeft % 60).padStart(2, "0")}`;
    return (
        <Translate>
            <div className="pos-screen">
                <header className="pos-checkout-header">
                    <div className="pos-brand-mark" aria-hidden="true">M</div>
                    <div className="pos-brand-copy">
                        <span>MINIMART POS</span>
                        <h1>Point of Sale</h1>
                    </div>
                    <div className="pos-header-session">
                        <span>{storeName}</span>
                        <b>{sessionNumber}</b>
                        <small>Register session</small>
                    </div>
                    <div className="pos-header-user">
                        <span className="pos-user-avatar">{(user?.full_name || user?.username || "A").slice(0, 1).toUpperCase()}</span>
                        <span><b>{user?.full_name || user?.username || "Administrator"}</b><small>{user?.role || "Staff"}</small></span>
                    </div>
                    <span className="pos-ready"><i /> Register ready</span>
                </header>
                <div className="pos-layout">
                    <div className="pos-left-column">
                        <section className="cart-panel pos-catalog-panel" aria-label="Product catalog">
                            <div className="catalog-heading">
                                <div>
                                    <span className="pos-section-kicker">PRODUCT CATALOG</span>
                                    <h2>Products</h2>
                                    <small>{catalogProducts.length} active products</small>
                                </div>
                                <span className="catalog-register-tag">Ready to add to sale</span>
                            </div>
                            <div className="catalog-toolbar">
                                <Search value={search} onChange={setSearch} placeholder="Search product name..." />
                                <div className="catalog-view-toggle" role="group" aria-label="Product display style">
                                    <button type="button" aria-label="Grid view" aria-pressed={catalogView === "grid"} className={catalogView === "grid" ? "selected" : ""} onClick={() => setCatalogView("grid")}><span aria-hidden="true">▦</span></button>
                                    <button type="button" aria-label="List view" aria-pressed={catalogView === "list"} className={catalogView === "list" ? "selected" : ""} onClick={() => setCatalogView("list")}><span aria-hidden="true">☷</span></button>
                                </div>
                            </div>
                            <div className="category-pills" aria-label="Filter by category">
                                <button type="button" className={!category ? "selected" : ""} onClick={() => setCategory("")}>All products</button>
                                {categories.map((item) => (
                                    <button type="button" className={category === String(item.category_id) ? "selected" : ""} key={item.category_id} onClick={() => setCategory(String(item.category_id))}>{item.category_name}</button>
                                ))}
                            </div>
                            <div className="product-grid-heading">
                                <b>Available products</b>
                                <span>{catalogProducts.length} results</span>
                            </div>
                            {productLoading ? (
                                <div className="catalog-loading"><Loading /></div>
                            ) : displayedProducts.length ? (
                                <div className={`product-grid pos-product-grid ${catalogView === "list" ? "list-view" : ""}`}>
                                    {displayedProducts.map((item) => {
                                        const outOfStock = Number(item.stock_quantity) <= 0;
                                        return (
                                            <article className="product-tile pos-product-card" key={item.product_id}>
                                                <button className="product-card-main" type="button" onClick={() => add(item)} disabled={outOfStock}>
                                                    <ProductArtwork product={item} className="tile-art" />
                                                    <b>{item.product_name}</b>
                                                    <small>{item.category?.category_name || item.unit}</small>
                                                    <span className="product-stock">Stock: {Number(item.stock_quantity).toLocaleString(appLocale(), { maximumFractionDigits: 3 })} {item.unit || ""}</span>
                                                </button>
                                                <div className="product-tile-bottom">
                                                    <strong>{money(Number(item.selling_price) * factor, currency)}</strong>
                                                    <button className="product-add" type="button" aria-label={`Add ${item.product_name} to sale`} disabled={outOfStock} onClick={() => add(item)}>+</button>
                                                </div>
                                            </article>
                                        );
                                    })}
                                </div>
                            ) : (
                                <Empty title="No products found" detail="Try another product name or category." />
                            )}
                            <div className="catalog-pagination">
                                <span>Showing {catalogProducts.length ? (currentCatalogPage - 1) * catalogPageSize + 1 : 0}–{Math.min(currentCatalogPage * catalogPageSize, catalogProducts.length)} of {catalogProducts.length} products</span>
                                <div className="pagination-controls" aria-label="Product pages">
                                    <button type="button" aria-label="Previous page" disabled={currentCatalogPage <= 1} onClick={() => setCatalogPage((page) => Math.max(1, page - 1))}>‹</button>
                                    {Array.from({ length: catalogPageCount }, (_, index) => index + 1).map((page) => (
                                        <button type="button" key={page} aria-current={currentCatalogPage === page ? "page" : undefined} className={currentCatalogPage === page ? "selected" : ""} onClick={() => setCatalogPage(page)}>{page}</button>
                                    ))}
                                    <button type="button" aria-label="Next page" disabled={currentCatalogPage >= catalogPageCount} onClick={() => setCatalogPage((page) => Math.min(catalogPageCount, page + 1))}>›</button>
                                </div>
                            </div>
                        </section>
                    </div>

                    <div className="pos-right-column">
                        <section className="cart-panel current-sale-panel">
                            <div className="cart-head">
                                <div>
                                    <h2>Current sale <span className="cart-count">{cart.length}</span></h2>
                                    <small>{cart.reduce((sum, item) => sum + Number(item.quantity || 0), 0).toLocaleString(appLocale(), { maximumFractionDigits: 3 })} total units</small>
                                </div>
                                <div className="cart-head-actions">
                                    <Button className="secondary hold-sale-button" type="button" disabled={!cart.length || Boolean(khqrPayment)} onClick={holdSale}>Hold sale</Button>
                                    <Button className="text-action danger-text clear-cart-button" type="button" disabled={!cart.length} onClick={() => { setCart([]); setKey(""); setError(""); }}>Clear cart</Button>
                                </div>
                            </div>
                            {heldSales.length > 0 && (
                                <details className="held-sales">
                                    <summary>Held sales ({heldSales.length})</summary>
                                    <div className="held-sales-list">
                                        {heldSales.map((heldSale) => (
                                            <div className="held-sale-row" key={heldSale.id}>
                                                <span><b>{heldSale.cart?.length || 0} items</b><small>{new Date(heldSale.held_at).toLocaleString(appLocale())}</small></span>
                                                <Button className="secondary" type="button" onClick={() => resumeHeldSale(heldSale.id)}>Resume</Button>
                                            </div>
                                        ))}
                                    </div>
                                </details>
                            )}
                            <div className="cart-list current-sale-list">
                                {cart.length ? cart.map((item) => (
                                    <article className="cart-line cart-item-card" key={item.product_id}>
                                        <ProductArtwork product={item} className="product-letter" />
                                        <div className="cart-item-details">
                                            <div className="cart-item-title">
                                                <b>{item.product_name}</b>
                                                <button className="remove-cart-item" type="button" aria-label={"Remove " + item.product_name} onClick={() => setQuantity(item.product_id, 0)}>×</button>
                                            </div>
                                            <small className="cart-item-meta">{money(Number(item.selling_price) * factor, currency)} / {item.unit || "Unit"}</small>
                                            <div className="cart-item-controls">
                                                <div className="qty-control" aria-label={"Quantity for " + item.product_name}>
                                                    <button type="button" aria-label="Decrease quantity" onClick={() => setQuantity(item.product_id, Number(item.quantity) - 1)}>−</button>
                                                    <input aria-label="Quantity" type="number" min="0.001" step="0.001" max={item.stock_quantity} value={item.quantity} onChange={(event) => setQuantity(item.product_id, event.target.value)} />
                                                    <button type="button" aria-label="Increase quantity" onClick={() => setQuantity(item.product_id, Number(item.quantity) + 1)}>+</button>
                                                </div>
                                                <span className="cart-item-unit-price">Stock {Number(item.stock_quantity).toLocaleString(appLocale(), { maximumFractionDigits: 3 })}</span>
                                            </div>
                                        </div>
                                        <div className="cart-item-total">
                                            <small>Subtotal</small>
                                            <b>{money(Number(item.selling_price) * Number(item.quantity) * factor, currency)}</b>
                                        </div>
                                    </article>
                                )) : (
                                    <Empty title="Your cart is empty" detail="Choose a product from the catalog to start this sale." />
                                )}
                            </div>
                        </section>

                        <aside className="checkout-panel">
                            <details className="checkout-options">
                                <summary>Customer and currency</summary>
                                <div className="checkout-options-grid">
                                    <label>
                                        Customer
                                        <select value={customer} onChange={(event) => { setCustomer(event.target.value); setKey(""); }}>
                                            <option value="">Walk-in customer</option>
                                            {customers.map((item) => <option key={item.customer_id} value={item.customer_id}>{item.customer_name}</option>)}
                                        </select>
                                    </label>
                                    <label>
                                        Currency
                                        <select value={currency} onChange={(event) => {
                                            setCurrency(event.target.value);
                                            setPayments((current) => current.map((payment) => ({ ...payment, amount: "" })));
                                            setKey("");
                                        }}>
                                            <option value="USD">USD - US Dollar</option>
                                            <option value="KHR">KHR - Cambodian Riel</option>
                                        </select>
                                    </label>
                                    {currency === "KHR" && (
                                        <label>
                                            KHR per USD
                                            <input type="number" min="1" value={rate} onChange={(event) => { setRate(event.target.value); setKey(""); }} />
                                        </label>
                                    )}
                                </div>
                            </details>
                            {manager(user) && (
                                <label className="discount-field checkout-discount">
                                    Discount ({currency})
                                    <input type="number" min="0" step="0.01" value={discount} onChange={(event) => { setDiscount(event.target.value); setKey(""); }} />
                                </label>
                            )}
                            <div className="cart-total checkout-totals">
                                <span>Subtotal</span><b>{money(subtotal, currency)}</b>
                                <span>Discount</span><b>{discountValue > 0 ? "- " + money(discountValue, currency) : money(0, currency)}</b>
                                <span>Tax ({(taxRate * 100).toLocaleString(appLocale(), { maximumFractionDigits: 2 })}%)</span><b>{money(taxValue, currency)}</b>
                                <strong>Total due</strong><strong>{money(total, currency)}</strong>
                            </div>
                            <section className="payment-entry pos-payment-entry">
                                <div className="payment-summary">
                                    <span>Payment method</span>
                                    <small>{payments.length === 1 ? payments[0].payment_method.replace("_", " ") : payments.length + " payment methods"}</small>
                                </div>
                                <div className="payment-entry-content">
                                    <div className="payment-entry-heading">
                                        <Button type="button" className="secondary" disabled={payments.length >= 5 || payments.some((payment) => payment.payment_method === "khqr")} onClick={addPayment}>+ Add payment</Button>
                                    </div>
                                    {payments.map((payment, index) => (
                                        <div className="payment-row pos-payment-row" key={payment.id}>
                                            {payments.length === 1 ? (
                                                <div className="payment-method-options" role="group" aria-label="Choose payment method">
                                                    {[
                                                        ["cash", "Cash", "cash"],
                                                        ["card", "Card", "card"],
                                                        ["khqr", "KHQR", "qr"],
                                                    ].map(([method, label, icon]) => (
                                                        <button type="button" key={method} className={payment.payment_method === method ? "selected" : ""} aria-pressed={payment.payment_method === method} onClick={() => updatePayment(payment.id, "payment_method", method)}>
                                                            <AppIcon name={icon} size={16} />{label}
                                                        </button>
                                                    ))}
                                                    <select value={["bank_transfer", "other"].includes(payment.payment_method) ? payment.payment_method : ""} aria-label="More payment methods" onChange={(event) => event.target.value && updatePayment(payment.id, "payment_method", event.target.value)}>
                                                        <option value="">More</option>
                                                        <option value="bank_transfer">Bank transfer</option>
                                                        <option value="other">Other</option>
                                                    </select>
                                                </div>
                                            ) : (
                                                <label>
                                                    Method {index + 1}
                                                    <select value={payment.payment_method} onChange={(event) => updatePayment(payment.id, "payment_method", event.target.value)}>
                                                        <option value="cash">Cash</option>
                                                        <option value="card">Card</option>
                                                        <option value="khqr">KHQR - Scan to pay</option>
                                                        <option value="bank_transfer">Bank transfer</option>
                                                        <option value="other">Other</option>
                                                    </select>
                                                </label>
                                            )}
                                            <label>
                                                {payment.payment_method === "cash" ? `Amount received (${currency})` : `Payment amount (${currency})`}
                                                <input type="number" min="0.01" step="0.01" disabled={payment.payment_method === "khqr"} value={payment.amount || (payments.length === 1 ? total.toFixed(2) : "")} onChange={(event) => updatePayment(payment.id, "amount", event.target.value)} placeholder={total.toFixed(2)} />
                                            </label>
                                            {payments.length > 1 && <Button type="button" className="text-action danger-text payment-remove" aria-label={"Remove payment " + (index + 1)} onClick={() => removePayment(payment.id)}>Remove</Button>}
                                        </div>
                                    ))}
                                    {payments.length === 1 && payments[0].payment_method === "cash" && (
                                        <div className="cash-shortcuts" aria-label="Quick cash amounts">
                                            {(currency === "USD" ? [1, 5, 10, 20] : [1000, 5000, 10000, 20000]).map((amount) => (
                                                <button type="button" key={amount} onClick={() => updatePayment(payments[0].id, "amount", (Number(payments[0].amount || total) + amount).toFixed(2))}>{money(amount, currency)}</button>
                                            ))}
                                        </div>
                                    )}
                                    <div className="payment-balance">
                                        <span>Received so far</span><b>{money(paymentReceived, currency)}</b>
                                        <span>{paymentChange > 0 ? "Change due" : "Balance due"}</span>
                                        <b>{money(paymentChange > 0 ? paymentChange : paymentBalance, currency)}</b>
                                    </div>
                                    {effectivePayments.some((payment) => payment.payment_method === "card") && (
                                        <label className="card-confirmation">
                                            <input type="checkbox" checked={cardPaymentConfirmed} onChange={(event) => setCardApprovalKey(event.target.checked ? cardConfirmationKey : "")} />
                                            <span>I confirm the card charge was approved on the store terminal.</span>
                                        </label>
                                    )}
                                    {!paymentPlanValid && (
                                        <small className="payment-hint">
                                            {effectivePayments.some((payment) => payment.payment_method === "khqr")
                                                ? "KHQR must be the only payment method and cover the exact total due."
                                                : "Payments must cover the total. Any change must be returned from the final cash row."}
                                        </small>
                                    )}
                                </div>
                            </section>
                            <ErrorMessage>{error}</ErrorMessage>
                            <div className="checkout-actions">
                                <Button className="primary checkout" disabled={busy || !cart.length || !paymentPlanValid || (hasCardPayment && !cardPaymentConfirmed)} onClick={checkout}>
                                    {busy ? "Processing…" : "Complete sale " + money(total, currency)}
                                </Button>
                                <Button className="secondary print-receipt-button" type="button" disabled={!lastReceipt} onClick={() => setReceipt(lastReceipt)}>Print receipt</Button>
                            </div>
                            <small className="secure-note">Live stock and totals are checked again when the sale is submitted.</small>
                        </aside>
                    </div>
                </div>
                {receipt && (
                    <Modal
                        title="Sale completed"
                        close={() => setReceipt(null)}
                    >
                        <Receipt result={receipt} />
                        <div className="modal-actions">
                            <Button
                                className="secondary"
                                onClick={() => setReceipt(null)}
                            >
                                Done
                            </Button>
                            <Button
                                className="primary"
                                onClick={() => window.print()}
                            >
                                Print receipt
                            </Button>
                        </div>
                    </Modal>
                )}
                {khqrPayment && (
                    <Modal
                        title="KHQR Payment"
                        close={() => {
                            if (khqrPayment.payment_status === "pending") {
                                cancelKhqr();
                            } else {
                                setKhqrPayment(null);
                                setKhqrReceiptResult(null);
                            }
                        }}
                    >
                        <div className="khqr-payment-modal">
                            <p className="khqr-description">
                                Scan the QR code to complete your payment.
                            </p>
                            <div className={`khqr-status ${khqrPayment.payment_status}`}>
                                <span className="khqr-status-dot" />
                                {khqrPayment.payment_status === "pending"
                                    ? "Waiting for payment"
                                    : khqrPayment.payment_status === "paid"
                                      ? khqrPayment.sale_status === "payment_review"
                                          ? "Payment received, but stock changed while waiting. Ask a manager to review this sale."
                                          : "Payment successful"
                                      : khqrPayment.payment_status === "expired"
                                        ? "Payment expired"
                                        : khqrPayment.payment_status === "failed"
                                          ? "Payment failed"
                                          : khqrPayment.payment_status === "duplicate_paid"
                                            ? "Payment received on another attempt. Ask a manager to review it."
                                            : "Payment verification needs manager review."}
                            </div>
                            {khqrPayment.payment_status === "pending" && (
                                <div className="khqr-countdown">
                                    Expires in <b>{khqrTimeLabel}</b>
                                </div>
                            )}
                            <div className="khqr-qr-frame">
                                {khqrQrImage ? (
                                    <img src={khqrQrImage} alt="Dynamic Bakong KHQR payment code" />
                                ) : (
                                    <span>Preparing payment QR...</span>
                                )}
                            </div>
                            <strong className="khqr-amount">
                                {money(khqrPayment.amount, khqrPayment.currency)}
                            </strong>
                            <span className="khqr-currency">
                                {khqrPayment.currency} · exact amount
                            </span>
                            <div className="khqr-reference">
                                <span>Invoice</span>
                                <b>{khqrPayment.invoice_number}</b>
                            </div>
                            {khqrStatusError && (
                                <div className="khqr-inline-error" role="alert">
                                    {khqrStatusError}
                                </div>
                            )}
                            <div className="modal-actions khqr-actions">
                                {khqrPayment.payment_status === "pending" && (
                                    <>
                                        <Button
                                            className="secondary"
                                            disabled={khqrBusy}
                                            onClick={() => verifyKhqr(khqrPayment.payment_id)}
                                        >
                                            Check payment
                                        </Button>
                                        <Button
                                            className="danger"
                                            disabled={khqrBusy}
                                            onClick={cancelKhqr}
                                        >
                                            Cancel payment
                                        </Button>
                                    </>
                                )}
                                {["expired", "failed"].includes(khqrPayment.payment_status) && (
                                    <>
                                        <Button
                                            className="secondary"
                                            onClick={() => setKhqrPayment(null)}
                                        >
                                            Close
                                        </Button>
                                        <Button
                                            className="primary"
                                            disabled={khqrBusy}
                                            onClick={retryKhqr}
                                        >
                                            Retry payment
                                        </Button>
                                    </>
                                )}
                                {khqrPayment.payment_status === "paid" && khqrPayment.sale_status === "completed" && (
                                    <Button
                                        className="primary"
                                        onClick={() => {
                                            setKhqrPayment(null);
                                            setReceipt(khqrReceiptResult);
                                            setKhqrReceiptResult(null);
                                        }}
                                    >
                                        View receipt
                                    </Button>
                                )}
                                {["paid", "duplicate_paid", "mismatch", "cancelled"].includes(khqrPayment.payment_status) && (
                                    <Button
                                        className="secondary"
                                        onClick={() => {
                                            setKhqrPayment(null);
                                            setKhqrReceiptResult(null);
                                        }}
                                    >
                                        Close
                                    </Button>
                                )}
                            </div>
                        </div>
                    </Modal>
                )}
            </div>
        </Translate>
    );
}

function Receipt({ result }) {
    const sale = result?.data;
    const { language, setLanguage } = useLanguage();
    const [store, setStore] = useState({ store_name: "MiniMart" });
    useEffect(() => {
        api.get("/store-info")
            .then((response) => setStore(response.data.data))
            .catch(() => {});
    }, []);
    if (!sale) return null;
    const info = result.receipt;
    const kh = language === "km";
    const labels = kh
        ? {
              invoice: "វិក្កយបត្រ",
              cashier: "អ្នកគិតលុយ",
              customer: "អតិថិជន",
              subtotal: "សរុបរង",
              discount: "បញ្ចុះតម្លៃ",
              tax: "ពន្ធ",
              total: "សរុប",
              received: "ប្រាក់ទទួល",
              change: "ប្រាក់អាប់",
              payment: "ការទូទាត់",
              thanks: "សូមអរគុណដែលបានមកទិញទំនិញ!",
          }
        : {
              invoice: "Invoice",
              cashier: "Cashier",
              customer: "Customer",
              subtotal: "Subtotal",
              discount: "Discount",
              tax: "Tax",
              total: "Total",
              received: "Cash received",
              change: "Change",
              payment: "Payment",
              thanks: "Thank you for shopping with us!",
          };
    return (
        <Translate>
            <div className="receipt" id="print-receipt">
                <div className="receipt-tools">
                    <label>
                        Receipt language
                        <select
                            value={language}
                            onChange={(e) => setLanguage(e.target.value)}
                        >
                            <option value="en">English</option>
                            <option value="km">ភាសាខ្មែរ</option>
                        </select>
                    </label>
                </div>
                <header>
                    <b>{store.store_name || "MiniMart"}</b>
                    {store.store_address && <span>{store.store_address}</span>}
                    {store.store_phone && <span>{store.store_phone}</span>}
                </header>
                <div className="receipt-meta">
                    <b>
                        {labels.invoice}: {sale.invoice_number}
                    </b>
                    <span>
                        {new Date(sale.sale_date).toLocaleString(appLocale())}
                    </span>
                    <span>
                        {labels.cashier}: {sale.user?.full_name}
                    </span>
                    <span>
                        {labels.customer}:{" "}
                        {sale.customer?.customer_name || "Walk-in"}
                    </span>
                </div>
                <div className="receipt-lines">
                    {sale.items?.map((item) => (
                        <div key={item.sale_item_id}>
                            <span>
                                {item.product?.product_name} × {item.quantity}
                            </span>
                            <b>{money(item.subtotal, sale.currency)}</b>
                            <small>
                                {money(item.unit_price, sale.currency)} each
                            </small>
                        </div>
                    ))}
                </div>
                <div className="receipt-sums">
                    <div>
                        <span>{labels.subtotal}</span>
                        <b>{money(sale.subtotal, sale.currency)}</b>
                    </div>
                    {Number(sale.discount) > 0 && (
                        <div>
                            <span>{labels.discount}</span>
                            <b>−{money(sale.discount, sale.currency)}</b>
                        </div>
                    )}
                    <div>
                        <span>{labels.tax}</span>
                        <b>{money(sale.tax, sale.currency)}</b>
                    </div>
                    <div className="receipt-grand">
                        <span>{labels.total}</span>
                        <b>{money(sale.total_amount, sale.currency)}</b>
                    </div>
                    {info?.cash_received?.map((cash, index) => (
                        <div key={index}>
                            <span>{labels.received}</span>
                            <b>{money(cash.amount_received, cash.currency)}</b>
                        </div>
                    ))}
                    <div>
                        <span>{labels.change}</span>
                        <b>
                            {money(
                                info?.change || 0,
                                info?.change_currency || sale.currency,
                            )}
                        </b>
                    </div>
                </div>
                <div className="receipt-payment">
                    {labels.payment}:{" "}
                    {sale.payments
                        ?.map((item) => item.payment_method.toUpperCase())
                        .join(" + ")}
                    {sale.payments?.some(
                        (item) => item.payment_status === "pending",
                    ) && " · KHQR pending confirmation"}
                </div>
                <footer>{labels.thanks}</footer>
            </div>
        </Translate>
    );
}

function Purchases({ notify }) {
    const [rows, setRows] = useState([]);
    const [suppliers, setSuppliers] = useState([]);
    const [products, setProducts] = useState([]);
    const [error, setError] = useState("");
    const [open, setOpen] = useState(false);
    const [supplier, setSupplier] = useState("");
    const [currency, setCurrency] = useState("USD");
    const [rate, setRate] = useState(4000);
    const [lines, setLines] = useState([
        { product_id: "", quantity: 1, unit_cost: 0 },
    ]);
    const [key, setKey] = useState("");
    const [selected, setSelected] = useState(null);
    const load = useCallback(async () => {
        try {
            const response = await api.get("/purchases", {
                params: { per_page: 50 },
            });
            setRows(response.data.data || []);
        } catch (e) {
            setError(errorText(e));
        }
    }, []);
    const showPurchase = async (id) => {
        try {
            const response = await api.get(`/purchases/${id}`);
            setSelected(response.data.data);
        } catch (e) {
            notify(errorText(e), "error");
        }
    };
    useEffect(() => {
        load();
        api.get("/suppliers", { params: { per_page: 100 } }).then((r) =>
            setSuppliers(r.data.data || []),
        );
        api.get("/products", {
            params: { per_page: 100, status: "active" },
        }).then((r) => setProducts(r.data.data || []));
    }, [load]);
    const update = (index, key, value) => {
        setKey("");
        setLines((old) =>
            old.map((line, i) =>
                i === index ? { ...line, [key]: value } : line,
            ),
        );
    };
    const total = lines.reduce(
        (sum, line) =>
            sum + Number(line.quantity || 0) * Number(line.unit_cost || 0),
        0,
    );
    const submit = async (event) => {
        event.preventDefault();
        setError("");
        const requestKey = key || crypto.randomUUID();
        setKey(requestKey);
        try {
            await api.post(
                "/purchases",
                {
                    supplier_id: Number(supplier),
                    currency,
                    exchange_rate: Number(rate),
                    items: lines.map((line) => ({
                        product_id: Number(line.product_id),
                        quantity: Number(line.quantity),
                        unit_cost: Number(line.unit_cost),
                    })),
                },
                { headers: { "Idempotency-Key": requestKey } },
            );
            setOpen(false);
            setKey("");
            setLines([{ product_id: "", quantity: 1, unit_cost: 0 }]);
            notify("Purchase received and stock updated.");
            load();
        } catch (e) {
            setError(errorText(e));
        }
    };
    return (
        <Translate>
            <>
                <Heading
                    eyebrow="OPERATIONS"
                    title="Purchases"
                    description="Receive stock from suppliers and update inventory."
                    action={
                        <Button
                            className="primary"
                            onClick={() => setOpen(true)}
                        >
                            ＋ New purchase
                        </Button>
                    }
                />
                <div className="panel table-panel">
                    <ErrorMessage>{error}</ErrorMessage>
                    {rows.length ? (
                        <div className="table-scroll">
                            <table>
                                <thead>
                                    <tr>
                                        <th>Purchase</th>
                                        <th>Supplier</th>
                                        <th>Date</th>
                                        <th>Items</th>
                                        <th>Amount</th>
                                        <th>Status</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {rows.map((item) => (
                                        <tr key={item.purchase_id}>
                                            <td>
                                                <button
                                                    className="text-action"
                                                    onClick={() =>
                                                        showPurchase(
                                                            item.purchase_id,
                                                        )
                                                    }
                                                >
                                                    PO-
                                                    {String(
                                                        item.purchase_id,
                                                    ).padStart(5, "0")}
                                                </button>
                                            </td>
                                            <td>
                                                {item.supplier?.supplier_name}
                                            </td>
                                            <td>
                                                {new Date(
                                                    item.purchase_date,
                                                ).toLocaleDateString(
                                                    appLocale(),
                                                )}
                                            </td>
                                            <td>{item.items_count}</td>
                                            <td>
                                                {money(
                                                    item.total_amount,
                                                    item.currency,
                                                )}
                                            </td>
                                            <td>
                                                <span className="status-pill positive">
                                                    {item.status}
                                                </span>
                                            </td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>
                    ) : (
                        <Empty
                            title="No purchases yet"
                            detail="Create a purchase to receive stock."
                        />
                    )}
                </div>
                {open && (
                    <Modal
                        title="Receive a purchase"
                        close={() => setOpen(false)}
                        wide
                    >
                        <form className="stack-form" onSubmit={submit}>
                            <div className="form-grid">
                                <label>
                                    Supplier
                                    <select
                                        required
                                        value={supplier}
                                        onChange={(e) =>
                                            setSupplier(e.target.value)
                                        }
                                    >
                                        <option value="">
                                            Choose supplier…
                                        </option>
                                        {suppliers.map((item) => (
                                            <option
                                                key={item.supplier_id}
                                                value={item.supplier_id}
                                            >
                                                {item.supplier_name}
                                            </option>
                                        ))}
                                    </select>
                                </label>
                                <label>
                                    Currency
                                    <select
                                        value={currency}
                                        onChange={(e) => {
                                            setCurrency(e.target.value);
                                            setKey("");
                                        }}
                                    >
                                        <option value="USD">USD</option>
                                        <option value="KHR">KHR</option>
                                    </select>
                                </label>
                                <label>
                                    KHR per USD
                                    <input
                                        type="number"
                                        min="1"
                                        value={rate}
                                        onChange={(e) => {
                                            setRate(e.target.value);
                                            setKey("");
                                        }}
                                    />
                                </label>
                            </div>
                            <div className="purchase-lines">
                                <div className="purchase-line labels">
                                    <span>Product</span>
                                    <span>Quantity</span>
                                    <span>Unit cost</span>
                                    <span />
                                </div>
                                {lines.map((line, index) => (
                                    <div className="purchase-line" key={index}>
                                        <select
                                            required
                                            value={line.product_id}
                                            onChange={(e) =>
                                                update(
                                                    index,
                                                    "product_id",
                                                    e.target.value,
                                                )
                                            }
                                        >
                                            <option value="">Product…</option>
                                            {products.map((item) => (
                                                <option
                                                    key={item.product_id}
                                                    value={item.product_id}
                                                >
                                                    {item.product_name}
                                                </option>
                                            ))}
                                        </select>
                                        <input
                                            type="number"
                                            min="0.001"
                                            step="0.001"
                                            required
                                            value={line.quantity}
                                            onChange={(e) =>
                                                update(
                                                    index,
                                                    "quantity",
                                                    e.target.value,
                                                )
                                            }
                                        />
                                        <input
                                            type="number"
                                            min="0"
                                            step="0.01"
                                            required
                                            value={line.unit_cost}
                                            onChange={(e) =>
                                                update(
                                                    index,
                                                    "unit_cost",
                                                    e.target.value,
                                                )
                                            }
                                        />
                                        <button
                                            type="button"
                                            className="text-action danger-text"
                                            onClick={() =>
                                                setLines((old) =>
                                                    old.filter(
                                                        (_, i) => i !== index,
                                                    ),
                                                )
                                            }
                                        >
                                            Remove
                                        </button>
                                    </div>
                                ))}
                            </div>
                            <Button
                                type="button"
                                className="secondary"
                                onClick={() =>
                                    setLines((old) => [
                                        ...old,
                                        {
                                            product_id: "",
                                            quantity: 1,
                                            unit_cost: 0,
                                        },
                                    ])
                                }
                            >
                                ＋ Add product
                            </Button>
                            <p className="purchase-total">
                                Purchase total <b>{money(total, currency)}</b>
                            </p>
                            <ErrorMessage>{error}</ErrorMessage>
                            <div className="modal-actions">
                                <Button
                                    type="button"
                                    className="secondary"
                                    onClick={() => setOpen(false)}
                                >
                                    Cancel
                                </Button>
                                <Button className="primary">
                                    Receive purchase
                                </Button>
                            </div>
                        </form>
                    </Modal>
                )}
                {selected && (
                    <PurchaseDetail
                        purchase={selected}
                        close={() => setSelected(null)}
                    />
                )}
            </>
        </Translate>
    );
}

function PurchaseDetail({ purchase, close }) {
    return (
        <Modal
            title={`Purchase PO-${String(purchase.purchase_id).padStart(5, "0")}`}
            close={close}
            wide
        >
            <div className="purchase-info">
                <span>
                    Supplier <b>{purchase.supplier?.supplier_name}</b>
                </span>
                <span>
                    Date{" "}
                    <b>
                        {new Date(purchase.purchase_date).toLocaleString(
                            appLocale(),
                        )}
                    </b>
                </span>
                <span>
                    Recorded by <b>{purchase.user?.full_name}</b>
                </span>
                <span>
                    Status <b>{purchase.status}</b>
                </span>
            </div>
            <div className="table-scroll">
                <table>
                    <thead>
                        <tr>
                            <th>Product</th>
                            <th>Quantity</th>
                            <th>Unit cost</th>
                            <th>Subtotal</th>
                        </tr>
                    </thead>
                    <tbody>
                        {purchase.items?.map((item) => (
                            <tr key={item.purchase_item_id}>
                                <td>{item.product?.product_name}</td>
                                <td>{item.quantity}</td>
                                <td>
                                    {money(item.unit_cost, purchase.currency)}
                                </td>
                                <td>
                                    {money(item.subtotal, purchase.currency)}
                                </td>
                            </tr>
                        ))}
                    </tbody>
                </table>
            </div>
            <div className="purchase-total">
                Purchase total{" "}
                <b>{money(purchase.total_amount, purchase.currency)}</b>
            </div>
            <div className="modal-actions">
                <Button className="secondary" onClick={close}>
                    Close
                </Button>
            </div>
        </Modal>
    );
}
function Inventory({ notify }) {
    const [data, setData] = useState(null);
    const [search, setSearch] = useState("");
    const [error, setError] = useState("");
    const [adjusting, setAdjusting] = useState(false);
    const [form, setForm] = useState({
        product_id: "",
        direction: "in",
        quantity: 1,
        note: "",
    });
    const load = useCallback(
        () =>
            api
                .get("/inventory", { params: { search, per_page: 100 } })
                .then((r) => setData(r.data))
                .catch((e) => setError(errorText(e))),
        [search],
    );
    useEffect(() => {
        const timer = setTimeout(load, 180);
        return () => clearTimeout(timer);
    }, [load]);
    const submit = async (event) => {
        event.preventDefault();
        try {
            await api.post("/inventory/adjustments", {
                ...form,
                product_id: Number(form.product_id),
                quantity: Number(form.quantity),
            });
            setAdjusting(false);
            setForm({ product_id: "", direction: "in", quantity: 1, note: "" });
            notify("Stock adjustment recorded.");
            load();
        } catch (e) {
            setError(errorText(e));
        }
    };
    return (
        <Translate>
            <>
                <Heading
                    eyebrow="OPERATIONS"
                    title="Inventory"
                    description="Review current levels and track stock movements."
                    action={
                        <Button
                            className="primary"
                            onClick={() => setAdjusting(true)}
                        >
                            ＋ Adjust stock
                        </Button>
                    }
                />
                <div className="panel table-panel">
                    <div className="table-toolbar">
                        <Search
                            value={search}
                            onChange={setSearch}
                            placeholder="Search products"
                        />
                        <span className="muted">Current stock</span>
                    </div>
                    <ErrorMessage>{error}</ErrorMessage>
                    {!data ? (
                        <Loading />
                    ) : data.products?.data?.length ? (
                        <div className="table-scroll">
                            <table>
                                <thead>
                                    <tr>
                                        <th>Product</th>
                                        <th>Category</th>
                                        <th>On hand</th>
                                        <th>Minimum</th>
                                        <th>Value at cost</th>
                                        <th>Level</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {data.products.data.map((item) => (
                                        <tr key={item.product_id}>
                                            <td>
                                                <b>{item.product_name}</b>
                                                <small className="cell-sub">
                                                    {item.barcode || item.unit}
                                                </small>
                                            </td>
                                            <td>
                                                {item.category?.category_name}
                                            </td>
                                            <td>
                                                {item.stock_quantity}{" "}
                                                {item.unit}
                                            </td>
                                            <td>{item.minimum_stock}</td>
                                            <td>
                                                {money(
                                                    Number(
                                                        item.stock_quantity,
                                                    ) * Number(item.cost_price),
                                                )}
                                            </td>
                                            <td>
                                                {Number(item.stock_quantity) <=
                                                0 ? (
                                                    <span className="status-pill negative">
                                                        Out of stock
                                                    </span>
                                                ) : Number(
                                                      item.stock_quantity,
                                                  ) <=
                                                  Number(item.minimum_stock) ? (
                                                    <span className="status-pill warning">
                                                        Low stock
                                                    </span>
                                                ) : (
                                                    <span className="status-pill positive">
                                                        In stock
                                                    </span>
                                                )}
                                            </td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>
                    ) : (
                        <Empty title="No inventory records" />
                    )}
                </div>
                <div className="panel movement-panel">
                    <div className="panel-heading">
                        <div>
                            <h2>Recent stock movements</h2>
                            <p>Purchases, sales, and adjustments</p>
                        </div>
                    </div>
                    {data?.movements?.length ? (
                        <div className="table-scroll">
                            <table>
                                <thead>
                                    <tr>
                                        <th>Date</th>
                                        <th>Product</th>
                                        <th>Movement</th>
                                        <th>Quantity</th>
                                        <th>User</th>
                                        <th>Note</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {data.movements.map((item) => (
                                        <tr key={item.movement_id}>
                                            <td>
                                                {new Date(
                                                    item.movement_date,
                                                ).toLocaleString(appLocale())}
                                            </td>
                                            <td>
                                                {item.product?.product_name}
                                            </td>
                                            <td>
                                                {item.movement_type.replaceAll(
                                                    "_",
                                                    " ",
                                                )}
                                            </td>
                                            <td>{item.quantity}</td>
                                            <td>{item.user?.full_name}</td>
                                            <td>{item.note || "—"}</td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>
                    ) : (
                        <Empty title="No stock movements" />
                    )}
                </div>
                {adjusting && (
                    <Modal
                        title="Adjust stock"
                        close={() => setAdjusting(false)}
                    >
                        <form className="stack-form" onSubmit={submit}>
                            <label>
                                Product
                                <select
                                    required
                                    value={form.product_id}
                                    onChange={(e) =>
                                        setForm({
                                            ...form,
                                            product_id: e.target.value,
                                        })
                                    }
                                >
                                    <option value="">Choose product…</option>
                                    {data?.products?.data?.map((item) => (
                                        <option
                                            key={item.product_id}
                                            value={item.product_id}
                                        >
                                            {item.product_name} ·{" "}
                                            {item.stock_quantity} on hand
                                        </option>
                                    ))}
                                </select>
                            </label>
                            <label>
                                Direction
                                <select
                                    value={form.direction}
                                    onChange={(e) =>
                                        setForm({
                                            ...form,
                                            direction: e.target.value,
                                        })
                                    }
                                >
                                    <option value="in">Stock in</option>
                                    <option value="out">Stock out</option>
                                </select>
                            </label>
                            <label>
                                Quantity
                                <input
                                    required
                                    type="number"
                                    min="0.001"
                                    step="0.001"
                                    value={form.quantity}
                                    onChange={(e) =>
                                        setForm({
                                            ...form,
                                            quantity: e.target.value,
                                        })
                                    }
                                />
                            </label>
                            <label>
                                Reason
                                <input
                                    required
                                    value={form.note}
                                    onChange={(e) =>
                                        setForm({
                                            ...form,
                                            note: e.target.value,
                                        })
                                    }
                                />
                            </label>
                            <ErrorMessage>{error}</ErrorMessage>
                            <div className="modal-actions">
                                <Button
                                    type="button"
                                    className="secondary"
                                    onClick={() => setAdjusting(false)}
                                >
                                    Cancel
                                </Button>
                                <Button className="primary">
                                    Save adjustment
                                </Button>
                            </div>
                        </form>
                    </Modal>
                )}
            </>
        </Translate>
    );
}

function Sales({ user, notify }) {
    const { t } = useLanguage();
    const [rows, setRows] = useState([]);
    const [search, setSearch] = useState("");
    const [from, setFrom] = useState("");
    const [to, setTo] = useState("");
    const [selected, setSelected] = useState(null);
    const [error, setError] = useState("");
    const [loading, setLoading] = useState(true);
    const load = useCallback(async () => {
        setLoading(true);
        try {
            const response = await api.get("/sales", {
                params: {
                    search,
                    from: from || undefined,
                    to: to || undefined,
                    per_page: 50,
                },
            });
            setRows(response.data.data || []);
        } catch (e) {
            setError(errorText(e));
        } finally {
            setLoading(false);
        }
    }, [search, from, to]);
    useEffect(() => {
        const timer = setTimeout(load, 180);
        return () => clearTimeout(timer);
    }, [load]);
    const show = async (id) => {
        try {
            const response = await api.get(`/sales/${id}`);
            setSelected(response.data.data);
        } catch (e) {
            notify(errorText(e), "error");
        }
    };
    const voidSale = async () => {
        if (
            !window.confirm(
                t(
                    `Void ${selected.invoice_number} and return the items to stock?`,
                ),
            )
        )
            return;
        const reason = window.prompt(t("Reason for voiding this sale:"));
        if (!reason || reason.trim().length < 3) return;
        try {
            const response = await api.post(`/sales/${selected.sale_id}/void`, {
                reason: reason.trim(),
            });
            setSelected(response.data.data);
            notify("Sale voided and inventory restored.");
            load();
        } catch (e) {
            notify(errorText(e), "error");
        }
    };
    return (
        <Translate>
            <>
                <Heading
                    eyebrow="INSIGHTS"
                    title="Sales history"
                    description="Search invoices and review completed transactions."
                    action={
                        <Link className="button primary" to="/pos">
                            ＋ New sale
                        </Link>
                    }
                />
                <div className="panel table-panel">
                    <div className="table-toolbar">
                        <Search
                            value={search}
                            onChange={setSearch}
                            placeholder="Invoice or customer"
                        />
                        <label className="date-filter">
                            From
                            <input
                                type="date"
                                value={from}
                                onChange={(e) => setFrom(e.target.value)}
                            />
                        </label>
                        <label className="date-filter">
                            To
                            <input
                                type="date"
                                value={to}
                                onChange={(e) => setTo(e.target.value)}
                            />
                        </label>
                    </div>
                    <ErrorMessage>{error}</ErrorMessage>
                    {loading ? (
                        <Loading />
                    ) : rows.length ? (
                        <div className="table-scroll">
                            <table>
                                <thead>
                                    <tr>
                                        <th>Invoice</th>
                                        <th>Date</th>
                                        <th>Customer</th>
                                        <th>Cashier</th>
                                        <th>Items</th>
                                        <th>Total</th>
                                        <th>Status</th>
                                        <th />
                                    </tr>
                                </thead>
                                <tbody>
                                    {rows.map((item) => (
                                        <tr key={item.sale_id}>
                                            <td>
                                                <b>{item.invoice_number}</b>
                                            </td>
                                            <td>
                                                {new Date(
                                                    item.sale_date,
                                                ).toLocaleString(appLocale())}
                                            </td>
                                            <td>
                                                {item.customer?.customer_name ||
                                                    "Walk-in"}
                                            </td>
                                            <td>{item.user?.full_name}</td>
                                            <td>{item.items_count}</td>
                                            <td>
                                                {money(
                                                    item.total_amount,
                                                    item.currency,
                                                )}
                                            </td>
                                            <td>
                                                <span
                                                    className={`status-pill ${item.status === "completed" ? "positive" : "muted"}`}
                                                >
                                                    {item.status}
                                                </span>
                                            </td>
                                            <td>
                                                <button
                                                    className="text-action"
                                                    onClick={() =>
                                                        show(item.sale_id)
                                                    }
                                                >
                                                    View receipt
                                                </button>
                                            </td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>
                    ) : (
                        <Empty
                            title="No sales found"
                            detail="Completed transactions will appear here."
                        />
                    )}
                </div>
                {selected && (
                    <Modal
                        title={`Receipt · ${selected.invoice_number}`}
                        close={() => setSelected(null)}
                    >
                        <Receipt result={{ data: selected }} />
                        <div className="modal-actions">
                            <Button
                                className="secondary"
                                onClick={() => window.print()}
                            >
                                Print receipt
                            </Button>
                            <span className="grow" />
                            {manager(user) &&
                                selected.status === "completed" && (
                                    <Button
                                        className="danger"
                                        onClick={voidSale}
                                    >
                                        Void sale
                                    </Button>
                                )}
                        </div>
                    </Modal>
                )}
            </>
        </Translate>
    );
}

function Payments({ notify }) {
    const [rows, setRows] = useState([]);
    const [status, setStatus] = useState("");
    const [error, setError] = useState("");
    const load = useCallback(
        () =>
            api
                .get("/payments", {
                    params: { status: status || undefined, per_page: 100 },
                })
                .then((r) => setRows(r.data.data || []))
                .catch((e) => setError(errorText(e))),
        [status],
    );
    useEffect(() => {
        load();
    }, [load]);
    const checkStatus = async (item) => {
        try {
            const response = await api.post(`/payments/${item.payment_id}/verify`);
            notify(response.data.status === "paid" ? "Payment verified with Bakong." : `Payment status: ${response.data.status}.`);
            load();
        } catch (e) {
            notify(errorText(e), "error");
        }
    };
    return (
        <Translate>
            <>
                <Heading
                    eyebrow="INSIGHTS"
                    title="Payments"
                    description="Review tender records and verify KHQR status with Bakong."
                />
                <div className="panel table-panel">
                    <div className="table-toolbar">
                        <div className="filter-tabs">
                            <button
                                className={!status ? "selected" : ""}
                                onClick={() => setStatus("")}
                            >
                                All
                            </button>
                            <button
                                className={
                                    status === "pending" ? "selected" : ""
                                }
                                onClick={() => setStatus("pending")}
                            >
                                Pending
                            </button>
                            <button
                                className={
                                    status === "completed" ? "selected" : ""
                                }
                                onClick={() => setStatus("completed")}
                            >
                                Completed
                            </button>
                        </div>
                        <span className="muted">
                            KHQR checks use the Bakong provider
                        </span>
                    </div>
                    <ErrorMessage>{error}</ErrorMessage>
                    {rows.length ? (
                        <div className="table-scroll">
                            <table>
                                <thead>
                                    <tr>
                                        <th>Date</th>
                                        <th>Invoice</th>
                                        <th>Method</th>
                                        <th>Amount</th>
                                        <th>Reference</th>
                                        <th>Status</th>
                                        <th />
                                    </tr>
                                </thead>
                                <tbody>
                                    {rows.map((item) => (
                                        <tr key={item.payment_id}>
                                            <td>
                                                {new Date(
                                                    item.payment_date,
                                                ).toLocaleString(appLocale())}
                                            </td>
                                            <td>{item.sale?.invoice_number}</td>
                                            <td>
                                                {item.payment_method
                                                    .replaceAll("_", " ")
                                                    .toUpperCase()}
                                            </td>
                                            <td>
                                                {money(
                                                    item.amount,
                                                    item.currency,
                                                )}
                                            </td>
                                            <td>
                                                {item.provider_reference || item.transaction_reference ||
                                                    "—"}
                                            </td>
                                            <td>
                                                <span
                                                    className={`status-pill ${["completed", "paid"].includes(item.payment_status) ? "positive" : ["failed", "expired", "mismatch", "duplicate_paid"].includes(item.payment_status) ? "negative" : "warning"}`}
                                                >
                                                    {item.payment_status}
                                                </span>
                                            </td>
                                            <td>
                                                {item.payment_method ===
                                                    "khqr" &&
                                                    ["pending", "failed", "expired", "cancelled"].includes(item.payment_status) && (
                                                        <button
                                                            className="text-action"
                                                            onClick={() =>
                                                                checkStatus(item)
                                                            }
                                                        >
                                                            Check status
                                                        </button>
                                                    )}
                                            </td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>
                    ) : (
                        <Empty title="No payment records" />
                    )}
                </div>
            </>
        </Translate>
    );
}

function Reports({ notify }) {
    const [type, setType] = useState("sales");
    const [from, setFrom] = useState(
        new Date(new Date().getFullYear(), new Date().getMonth(), 1)
            .toISOString()
            .slice(0, 10),
    );
    const [to, setTo] = useState(new Date().toISOString().slice(0, 10));
    const [report, setReport] = useState(null);
    const [error, setError] = useState("");
    const load = useCallback(
        () =>
            api
                .get("/reports", { params: { type, from, to, per_page: 100 } })
                .then((r) => setReport(r.data))
                .catch((e) => setError(errorText(e))),
        [type, from, to],
    );
    useEffect(() => {
        load();
    }, [load]);
    const rows =
        report?.data?.data || (Array.isArray(report?.data) ? report.data : []);
    const columns =
        type === "sales"
            ? [
                  ["invoice_number", "Invoice"],
                  ["sale_date", "Date"],
                  ["customer.customer_name", "Customer"],
                  ["user.full_name", "Cashier"],
                  ["total_amount", "Total"],
              ]
            : type === "products"
              ? [
                    ["product_name", "Product"],
                    ["barcode", "Barcode"],
                    ["quantity_sold", "Quantity sold"],
                    ["revenue", "Revenue"],
                ]
              : type === "payments"
                ? [
                      ["payment_date", "Date"],
                      ["sale.invoice_number", "Invoice"],
                      ["payment_method", "Method"],
                      ["amount", "Amount"],
                      ["currency", "Currency"],
                      ["payment_status", "Status"],
                  ]
                : type === "purchases"
                  ? [
                        ["purchase_date", "Date"],
                        ["supplier.supplier_name", "Supplier"],
                        ["total_amount", "Total"],
                        ["currency", "Currency"],
                        ["status", "Status"],
                    ]
                  : type === "cashiers"
                    ? [
                          ["full_name", "Cashier"],
                          ["transactions", "Transactions"],
                          ["revenue", "Revenue"],
                      ]
                    : [
                          ["product_name", "Product"],
                          ["category.category_name", "Category"],
                          ["stock_quantity", "On hand"],
                          ["minimum_stock", "Minimum"],
                          ["cost_price", "Cost"],
                      ];
    const exportCsv = () => {
        const csv = [
            columns.map(([, label]) => label).join(","),
            ...rows.map((row) =>
                columns
                    .map(
                        ([key]) =>
                            `"${String(pathValue(row, key) ?? "").replaceAll('"', '""')}"`,
                    )
                    .join(","),
            ),
        ].join("\n");
        const href = URL.createObjectURL(new Blob([csv], { type: "text/csv" }));
        const link = document.createElement("a");
        link.href = href;
        link.download = `minimart-${type}-${from}-${to}.csv`;
        link.click();
        URL.revokeObjectURL(href);
        notify("CSV report exported.");
    };
    return (
        <Translate>
            <>
                <Heading
                    eyebrow="INSIGHTS"
                    title="Reports"
                    description="Explore store sales, payments, purchases, and inventory."
                    action={
                        <Button
                            className="secondary"
                            disabled={!rows.length}
                            onClick={exportCsv}
                        >
                            Export CSV ↓
                        </Button>
                    }
                />
                <div className="panel report-controls">
                    <label>
                        Report
                        <select
                            value={type}
                            onChange={(e) => setType(e.target.value)}
                        >
                            {[
                                ["sales", "Sales"],
                                ["products", "Product sales"],
                                ["inventory", "Inventory"],
                                ["purchases", "Purchases"],
                                ["payments", "Payments"],
                                ["cashiers", "Cashier performance"],
                            ].map(([value, label]) => (
                                <option key={value} value={value}>
                                    {label}
                                </option>
                            ))}
                        </select>
                    </label>
                    <label>
                        From
                        <input
                            type="date"
                            value={from}
                            onChange={(e) => setFrom(e.target.value)}
                        />
                    </label>
                    <label>
                        To
                        <input
                            type="date"
                            value={to}
                            onChange={(e) => setTo(e.target.value)}
                        />
                    </label>
                </div>
                {report?.summary && (
                    <div className="quick-stats">
                        <span>
                            <b>
                                {report.summary.transactions ??
                                    report.summary.products}
                            </b>{" "}
                            records
                        </span>
                        <span>
                            Sales{" "}
                            <b>
                                {money(
                                    report.summary.total ??
                                        report.summary.retail_value,
                                )}
                            </b>
                        </span>
                        <span>
                            Discounts <b>{money(report.summary.discount)}</b>
                        </span>
                        <span>
                            Inventory cost{" "}
                            <b>{money(report.summary.cost_value)}</b>
                        </span>
                    </div>
                )}
                <div className="panel table-panel">
                    <ErrorMessage>{error}</ErrorMessage>
                    {!report ? (
                        <Loading />
                    ) : rows.length ? (
                        <div className="table-scroll">
                            <table>
                                <thead>
                                    <tr>
                                        {columns.map(([, label]) => (
                                            <th key={label}>{label}</th>
                                        ))}
                                    </tr>
                                </thead>
                                <tbody>
                                    {rows.map((row, index) => (
                                        <tr
                                            key={
                                                row.sale_id ||
                                                row.payment_id ||
                                                row.product_id ||
                                                row.purchase_id ||
                                                index
                                            }
                                        >
                                            {columns.map(([key, label]) => (
                                                <td key={label}>
                                                    {key.includes("amount") ||
                                                    key === "revenue" ||
                                                    key === "cost_price"
                                                        ? money(
                                                              pathValue(
                                                                  row,
                                                                  key,
                                                              ),
                                                              row.currency ||
                                                                  "USD",
                                                          )
                                                        : key.endsWith("date")
                                                          ? new Date(
                                                                pathValue(
                                                                    row,
                                                                    key,
                                                                ),
                                                            ).toLocaleString(
                                                                appLocale(),
                                                            )
                                                          : (pathValue(
                                                                row,
                                                                key,
                                                            ) ?? "—")}
                                                </td>
                                            ))}
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>
                    ) : (
                        <Empty
                            title="No report rows"
                            detail="Try a wider date range."
                        />
                    )}
                </div>
            </>
        </Translate>
    );
}

function Settings() {
    const [settings, setSettings] = useState(null);
    useEffect(() => {
        api.get("/settings")
            .then((r) => setSettings(r.data.data))
            .catch(() => {});
    }, []);
    const fields = settings && [
        ["Store name", settings.store_name],
        ["Store address", settings.store_address || "Not configured"],
        ["Store phone", settings.store_phone || "Not configured"],
        ["Default currency", settings.default_currency],
        ["KHR per USD", settings.exchange_rate],
        ["Tax rate", `${Number(settings.tax_rate) * 100}%`],
    ];
    return (
        <Translate>
            <>
                <Heading
                    eyebrow="ADMINISTRATION"
                    title="Store settings"
                    description="Configuration printed on receipts and used for transactions."
                />
                {!settings ? (
                    <Loading />
                ) : (
                    <>
                        <div className="settings-grid">
                            {fields.map(([label, value]) => (
                                <div className="panel setting-card" key={label}>
                                    <small>{label}</small>
                                    <b>{value}</b>
                                </div>
                            ))}
                        </div>
                        <div className="panel settings-note">
                            <span>i</span>
                            <div>
                                <b>Update store details</b>
                                <p>
                                    These values come from <code>STORE_*</code>{" "}
                                    and <code>POS_*</code> entries in{" "}
                                    <code>backend/.env</code>. Change the
                                    matching values and restart Laravel. This
                                    page never displays database credentials.
                                </p>
                            </div>
                        </div>
                    </>
                )}
            </>
        </Translate>
    );
}

function Profile({ user }) {
    return (
        <Translate>
            <>
                <Heading
                    eyebrow="ACCOUNT"
                    title="Your profile"
                    description="Your account and access details."
                />
                <div className="panel profile-card">
                    <span className="profile-avatar">
                        {user.full_name?.slice(0, 1)?.toUpperCase()}
                    </span>
                    <div>
                        <h2>{user.full_name}</h2>
                        <p>{user.role}</p>
                        <dl>
                            <dt>Username</dt>
                            <dd>{user.username}</dd>
                            <dt>Email</dt>
                            <dd>{user.email || "Not set"}</dd>
                            <dt>Phone</dt>
                            <dd>{user.phone || "Not set"}</dd>
                            <dt>Status</dt>
                            <dd>
                                <span className="status-pill positive">
                                    {user.status}
                                </span>
                            </dd>
                        </dl>
                    </div>
                </div>
            </>
        </Translate>
    );
}

createRoot(document.getElementById("root")).render(
    <BrowserRouter>
        <App />
    </BrowserRouter>,
);
