const fs = require('node:fs');
const path = require('node:path');

const fields = (rows) => rows.map(([name, type, key = '', note = '']) => ({ name, type, key, note }));
const tables = [
  { name: 'ROLES', x: 90, y: 190, fields: fields([
    ['role_id', 'BIGINT', 'PK', 'unsigned, auto increment'], ['role_name', 'VARCHAR(50)', 'UK'],
    ['description', 'TEXT', '', 'nullable'], ['created_at', 'TIMESTAMP'], ['updated_at', 'TIMESTAMP'],
  ]) },
  { name: 'USERS', x: 890, y: 190, fields: fields([
    ['user_id', 'BIGINT', 'PK', 'unsigned, auto increment'], ['role_id', 'BIGINT', 'FK', '-> roles.role_id'],
    ['full_name', 'VARCHAR(150)'], ['username', 'VARCHAR(100)', 'UK'], ['email', 'VARCHAR(150)', 'UK', 'nullable'],
    ['password', 'VARCHAR(255)', '', 'hashed'], ['phone', 'VARCHAR(30)', '', 'nullable'],
    ['status', 'VARCHAR(20)', '', 'default active'], ['created_at', 'TIMESTAMP'], ['updated_at', 'TIMESTAMP'],
  ]) },
  { name: 'CATEGORIES', x: 1690, y: 190, fields: fields([
    ['category_id', 'BIGINT', 'PK', 'unsigned, auto increment'], ['category_name', 'VARCHAR(100)', 'UK'],
    ['description', 'TEXT', '', 'nullable'], ['created_at', 'TIMESTAMP'], ['updated_at', 'TIMESTAMP'],
  ]) },
  { name: 'PRODUCTS', x: 2490, y: 190, fields: fields([
    ['product_id', 'BIGINT', 'PK', 'unsigned, auto increment'], ['category_id', 'BIGINT', 'FK', '-> categories.category_id'],
    ['product_name', 'VARCHAR(150)'], ['barcode', 'VARCHAR(100)', 'UK', 'nullable'], ['description', 'TEXT', '', 'nullable'],
    ['cost_price', 'DECIMAL(12,2)', '', 'default 0.00'], ['selling_price', 'DECIMAL(12,2)', '', 'default 0.00'],
    ['stock_quantity', 'DECIMAL(12,3)', '', 'default 0.000'], ['minimum_stock', 'DECIMAL(12,3)', '', 'default 0.000'],
    ['unit', 'VARCHAR(30)', '', 'default piece'], ['status', 'VARCHAR(20)', '', 'default active'],
    ['created_at', 'TIMESTAMP'], ['updated_at', 'TIMESTAMP'],
  ]) },
  { name: 'CUSTOMERS', x: 90, y: 920, fields: fields([
    ['customer_id', 'BIGINT', 'PK', 'unsigned, auto increment'], ['customer_name', 'VARCHAR(150)'],
    ['phone', 'VARCHAR(30)', '', 'nullable'], ['email', 'VARCHAR(150)', '', 'nullable'],
    ['address', 'TEXT', '', 'nullable'], ['created_at', 'TIMESTAMP'], ['updated_at', 'TIMESTAMP'],
  ]) },
  { name: 'SALES', x: 890, y: 920, fields: fields([
    ['sale_id', 'BIGINT', 'PK', 'unsigned, auto increment'], ['customer_id', 'BIGINT', 'FK', 'nullable -> customers.customer_id'],
    ['user_id', 'BIGINT', 'FK', '-> users.user_id'], ['invoice_number', 'VARCHAR(50)', 'UK'],
    ['sale_date', 'DATETIME', '', 'default current timestamp'], ['subtotal', 'DECIMAL(12,2)', '', 'default 0.00'],
    ['discount', 'DECIMAL(12,2)', '', 'default 0.00'], ['tax', 'DECIMAL(12,2)', '', 'default 0.00'],
    ['total_amount', 'DECIMAL(12,2)', '', 'default 0.00'], ['currency', 'CHAR(3)', '', 'default USD'],
    ['exchange_rate', 'DECIMAL(12,4)', '', 'default 4000.0000'], ['status', 'VARCHAR(30)', '', 'default completed'],
    ['created_at', 'TIMESTAMP'], ['updated_at', 'TIMESTAMP'],
  ]) },
  { name: 'SALE_ITEMS', x: 1690, y: 920, fields: fields([
    ['sale_item_id', 'BIGINT', 'PK', 'unsigned, auto increment'], ['sale_id', 'BIGINT', 'FK', '-> sales.sale_id'],
    ['product_id', 'BIGINT', 'FK', '-> products.product_id'], ['quantity', 'DECIMAL(12,3)'],
    ['unit_price', 'DECIMAL(12,2)'], ['unit_cost', 'DECIMAL(12,2)'], ['subtotal', 'DECIMAL(12,2)'],
    ['created_at', 'TIMESTAMP'], ['updated_at', 'TIMESTAMP'],
  ]) },
  { name: 'PAYMENTS', x: 2490, y: 920, fields: fields([
    ['payment_id', 'BIGINT', 'PK', 'unsigned, auto increment'], ['sale_id', 'BIGINT', 'FK', '-> sales.sale_id'],
    ['payment_method', 'VARCHAR(30)'], ['amount', 'DECIMAL(12,2)'], ['currency', 'CHAR(3)', '', 'default USD'],
    ['exchange_rate', 'DECIMAL(12,4)', '', 'default 4000.0000'], ['payment_status', 'VARCHAR(30)', '', 'default completed'],
    ['transaction_reference', 'VARCHAR(150)', '', 'nullable'], ['payment_date', 'DATETIME', '', 'default current timestamp'],
    ['qr_payload', 'TEXT', '', 'nullable'], ['provider_reference', 'VARCHAR(100)', 'UK', 'nullable'],
    ['expires_at', 'DATETIME', '', 'nullable'], ['paid_at', 'DATETIME', '', 'nullable'],
    ['created_at', 'TIMESTAMP'], ['updated_at', 'TIMESTAMP'],
  ]) },
  { name: 'SUPPLIERS', x: 90, y: 1650, fields: fields([
    ['supplier_id', 'BIGINT', 'PK', 'unsigned, auto increment'], ['supplier_name', 'VARCHAR(150)'],
    ['contact_person', 'VARCHAR(150)', '', 'nullable'], ['phone', 'VARCHAR(30)', '', 'nullable'],
    ['email', 'VARCHAR(150)', '', 'nullable'], ['address', 'TEXT', '', 'nullable'],
    ['created_at', 'TIMESTAMP'], ['updated_at', 'TIMESTAMP'],
  ]) },
  { name: 'PURCHASES', x: 890, y: 1650, fields: fields([
    ['purchase_id', 'BIGINT', 'PK', 'unsigned, auto increment'], ['supplier_id', 'BIGINT', 'FK', '-> suppliers.supplier_id'],
    ['user_id', 'BIGINT', 'FK', '-> users.user_id'], ['purchase_date', 'DATETIME', '', 'default current timestamp'],
    ['total_amount', 'DECIMAL(12,2)', '', 'default 0.00'], ['currency', 'CHAR(3)', '', 'default USD'],
    ['exchange_rate', 'DECIMAL(12,4)', '', 'default 4000.0000'], ['status', 'VARCHAR(30)', '', 'default completed'],
    ['created_at', 'TIMESTAMP'], ['updated_at', 'TIMESTAMP'],
  ]) },
  { name: 'PURCHASE_ITEMS', x: 1690, y: 1650, fields: fields([
    ['purchase_item_id', 'BIGINT', 'PK', 'unsigned, auto increment'], ['purchase_id', 'BIGINT', 'FK', '-> purchases.purchase_id'],
    ['product_id', 'BIGINT', 'FK', '-> products.product_id'], ['quantity', 'DECIMAL(12,3)'],
    ['unit_cost', 'DECIMAL(12,2)'], ['subtotal', 'DECIMAL(12,2)'], ['created_at', 'TIMESTAMP'], ['updated_at', 'TIMESTAMP'],
  ]) },
  { name: 'STOCK_MOVEMENTS', x: 2490, y: 1650, fields: fields([
    ['movement_id', 'BIGINT', 'PK', 'unsigned, auto increment'], ['product_id', 'BIGINT', 'FK', '-> products.product_id'],
    ['user_id', 'BIGINT', 'FK', '-> users.user_id'], ['movement_type', 'VARCHAR(30)'], ['quantity', 'DECIMAL(12,3)'],
    ['reference_type', 'VARCHAR(30)', '', 'nullable; generic source type'], ['reference_id', 'BIGINT', '', 'unsigned, nullable; no FK'],
    ['note', 'TEXT', '', 'nullable'], ['movement_date', 'DATETIME', '', 'default current timestamp'],
    ['created_at', 'TIMESTAMP'], ['updated_at', 'TIMESTAMP'],
  ]) },
];

const relations = [
  ['ROLES.role_id', 'USERS.role_id', '1 role to many users'],
  ['CATEGORIES.category_id', 'PRODUCTS.category_id', '1 category to many products'],
  ['CUSTOMERS.customer_id', 'SALES.customer_id', 'customer optional on a sale'],
  ['USERS.user_id', 'SALES.user_id', '1 user to many sales'],
  ['SALES.sale_id', 'SALE_ITEMS.sale_id', '1 sale to many sale items'],
  ['PRODUCTS.product_id', 'SALE_ITEMS.product_id', '1 product to many sale items'],
  ['SALES.sale_id', 'PAYMENTS.sale_id', '1 sale to many payments'],
  ['SUPPLIERS.supplier_id', 'PURCHASES.supplier_id', '1 supplier to many purchases'],
  ['USERS.user_id', 'PURCHASES.user_id', '1 user to many purchases'],
  ['PURCHASES.purchase_id', 'PURCHASE_ITEMS.purchase_id', '1 purchase to many purchase items'],
  ['PRODUCTS.product_id', 'PURCHASE_ITEMS.product_id', '1 product to many purchase items'],
  ['PRODUCTS.product_id', 'STOCK_MOVEMENTS.product_id', '1 product to many stock movements'],
  ['USERS.user_id', 'STOCK_MOVEMENTS.user_id', '1 user to many stock movements'],
];

const esc = (value) => String(value).replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;').replaceAll('"', '&quot;');
const cardWidth = 700;
const rowHeight = 40;
const cardHeight = (table) => 76 + table.fields.length * rowHeight;
const tableByName = Object.fromEntries(tables.map((table) => [table.name, table]));
const arrow = '#25835c';

function relationPath(d) {
  return `<path d="${d}" fill="none" stroke="${arrow}" stroke-width="4" stroke-linecap="round" stroke-linejoin="round" marker-end="url(#arrow)" opacity=".78"/>`;
}

function drawTable(table) {
  const h = cardHeight(table);
  const x = table.x;
  const y = table.y;
  const rows = table.fields.map((field, index) => {
    const top = y + 76 + index * rowHeight;
    const badge = field.key ? `<rect x="${x + 638}" y="${top + 5}" width="42" height="24" rx="8" fill="${field.key === 'PK' ? '#0f6b45' : field.key === 'FK' ? '#d1fae5' : '#e8ddff'}"/><text x="${x + 659}" y="${top + 22}" class="key ${field.key.toLowerCase()}">${field.key}</text>` : '';
    const note = field.note ? `<text x="${x + 280}" y="${top + 34}" class="note">${esc(field.note)}</text>` : '';
    return `<g><rect x="${x + 1}" y="${top}" width="${cardWidth - 2}" height="${rowHeight}" fill="${index % 2 ? '#fbfdfc' : '#f3f8f5'}"/><text x="${x + 22}" y="${top + 22}" class="field">${esc(field.name)}</text><text x="${x + 280}" y="${top + 22}" class="type">${esc(field.type)}</text>${badge}${note}</g>`;
  }).join('');
  return `<g><rect x="${x}" y="${y}" width="${cardWidth}" height="${h}" rx="18" fill="#ffffff" stroke="#bfd9ca" stroke-width="2" filter="url(#shadow)"/><path d="M${x + 18} ${y} H${x + cardWidth - 18} Q${x + cardWidth} ${y} ${x + cardWidth} ${y + 18} V${y + 62} H${x} V${y + 18} Q${x} ${y} ${x + 18} ${y}" fill="#075b3d"/><text x="${x + 22}" y="${y + 40}" class="table-title">${table.name}</text><text x="${x + cardWidth - 24}" y="${y + 38}" class="column-count" text-anchor="end">${table.fields.length} COLUMNS</text>${rows}</g>`;
}

const edgeLayer = [
  relationPath('M790 330 C825 330 855 330 890 330'),
  relationPath('M2390 330 C2425 330 2455 330 2490 330'),
  relationPath('M790 1060 C825 1060 855 1060 890 1060'),
  relationPath(`M1240 ${tables[1].y + cardHeight(tables[1])} L1240 ${tables[5].y}`),
  relationPath('M1590 1050 C1625 1050 1655 1050 1690 1050'),
  relationPath('M1590 930 L1640 875 L2440 875 L2440 1040 L2490 1040'),
  relationPath('M2490 786 C2460 850 2435 930 2390 1000'),
  relationPath('M790 1790 C825 1790 855 1790 890 1790'),
  relationPath(`M890 ${tables[1].y + cardHeight(tables[1]) - 35} L845 ${tables[1].y + cardHeight(tables[1]) - 35} L845 1840 L890 1840`),
  relationPath('M1590 1790 C1625 1790 1655 1790 1690 1790'),
  relationPath('M3190 786 L3235 786 L3235 2210 L2420 2210 L2420 2020 L2390 2020'),
  relationPath('M3190 800 L3245 800 L3245 1900 L3190 1900'),
  relationPath('M890 640 L850 640 L850 2260 L2470 2260 L2470 2130 L2490 2130'),
].join('');

const relationshipList = relations.map(([from, to, desc], index) => {
  const col = index < 7 ? 0 : 1;
  const row = col === 0 ? index : index - 7;
  const x = col === 0 ? 110 : 1660;
  const y = 2350 + row * 36;
  return `<g><circle cx="${x}" cy="${y - 6}" r="5" fill="#25835c"/><text x="${x + 18}" y="${y}" class="rel"><tspan class="rel-table">${esc(from)}</tspan><tspan>  -&gt;  </tspan><tspan class="rel-table">${esc(to)}</tspan><tspan class="rel-desc">  (${esc(desc)})</tspan></text></g>`;
}).join('');

const svg = `<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="http://www.w3.org/2000/svg" width="3270" height="2650" viewBox="0 0 3270 2650" role="img" aria-labelledby="title desc">
  <title id="title">MiniMart POS full database ER diagram</title>
  <desc id="desc">Twelve live database tables, their columns and foreign key relationships.</desc>
  <defs>
    <filter id="shadow" x="-10%" y="-10%" width="120%" height="130%"><feDropShadow dx="0" dy="5" stdDeviation="7" flood-color="#123d2c" flood-opacity=".12"/></filter>
    <marker id="arrow" markerWidth="10" markerHeight="10" refX="8" refY="5" orient="auto"><path d="M0 0 L10 5 L0 10 Z" fill="${arrow}"/></marker>
  </defs>
  <style>
    text{font-family:Arial,Helvetica,sans-serif;fill:#173b2b}
    .title{font-size:42px;font-weight:700;fill:#064e3b}
    .subtitle{font-size:21px;fill:#456858}
    .legend{font-size:17px;font-weight:700;fill:#405f50}
    .table-title{font-size:22px;font-weight:700;letter-spacing:.6px;fill:#fff}
    .column-count{font-size:14px;font-weight:700;letter-spacing:.8px;fill:#d1fae5}
    .field{font-size:17px;font-weight:700;fill:#193d2c}
    .type{font-size:14px;font-family:Consolas,monospace;fill:#587162}
    .note{font-size:11px;fill:#789080}
    .key{font-size:12px;font-weight:700;text-anchor:middle;fill:#fff}
    .key.fk,.key.uk{fill:#075b3d}
    .rel{font-size:15px;fill:#395948}
    .rel-table{font-weight:700;fill:#075b3d}
    .rel-desc{font-size:13px;fill:#6b7d72}
    .section{font-size:24px;font-weight:700;fill:#064e3b}
    .footnote{font-size:14px;fill:#526d5d}
  </style>
  <rect width="3270" height="2650" fill="#f2f7f4"/>
  <rect x="0" y="0" width="3270" height="145" fill="#ffffff"/>
  <text x="90" y="66" class="title">MiniMart POS - Database ER Diagram</text>
  <text x="92" y="106" class="subtitle">Live minimart_pos schema | 12 tables | 13 foreign-key relationships | structure only</text>
  <g transform="translate(2230 55)"><rect width="46" height="28" rx="8" fill="#0f6b45"/><text x="23" y="19" class="key">PK</text><text x="56" y="19" class="legend">Primary key</text><rect x="210" width="46" height="28" rx="8" fill="#d1fae5"/><text x="233" y="19" class="key fk">FK</text><text x="266" y="19" class="legend">Foreign key</text><rect x="425" width="46" height="28" rx="8" fill="#e8ddff"/><text x="448" y="19" class="key uk">UK</text><text x="481" y="19" class="legend">Unique key</text></g>
  ${tables.map(drawTable).join('\n  ')}
  <g>${edgeLayer}</g>
  <text x="90" y="2304" class="section">FOREIGN KEY RELATIONSHIPS</text>
  ${relationshipList}
  <text x="90" y="2610" class="footnote">All foreign keys use ON UPDATE CASCADE and ON DELETE RESTRICT. created_at and updated_at default to the current timestamp.</text>
  <text x="90" y="2633" class="footnote">stock_movements.reference_type / reference_id are generic source fields; reference_id is not a foreign key.</text>
</svg>`;

const output = path.join(__dirname, 'ER_DIAGRAM.svg');
fs.writeFileSync(output, svg, 'utf8');
console.log(`Wrote ${output}`);
