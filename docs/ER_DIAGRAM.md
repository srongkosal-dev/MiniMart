# MiniMart POS database ER diagram

This is the full column-level diagram for the live `minimart_pos` database inspected on November 11, 2026. It includes all 12 application tables, their columns, keys, and relationships.

![Full MiniMart POS database ER diagram](ER_DIAGRAM.png)

Image files: [PNG](ER_DIAGRAM.png) and [scalable SVG](ER_DIAGRAM.svg). The SVG drawing source is [render_erd.cjs](render_erd.cjs).

## Entity relationship diagram

```mermaid
erDiagram
    ROLES ||--o{ USERS : assigns
    CATEGORIES ||--o{ PRODUCTS : groups
    CUSTOMERS o|--o{ SALES : associated_with
    USERS ||--o{ SALES : processes
    SALES ||--o{ SALE_ITEMS : contains
    PRODUCTS ||--o{ SALE_ITEMS : sold_as
    SALES ||--o{ PAYMENTS : paid_by
    SUPPLIERS ||--o{ PURCHASES : supplies
    USERS ||--o{ PURCHASES : records
    PURCHASES ||--o{ PURCHASE_ITEMS : contains
    PRODUCTS ||--o{ PURCHASE_ITEMS : received_as
    PRODUCTS ||--o{ STOCK_MOVEMENTS : tracks
    USERS ||--o{ STOCK_MOVEMENTS : records

    ROLES {
        bigint role_id PK "unsigned, auto increment"
        varchar role_name UK "50"
        text description "nullable"
        timestamp created_at
        timestamp updated_at
    }
    USERS {
        bigint user_id PK "unsigned, auto increment"
        bigint role_id FK "unsigned"
        varchar full_name "150"
        varchar username UK "100"
        varchar email UK "150, nullable"
        varchar password "255, hashed"
        varchar phone "30, nullable"
        varchar status "20, default active"
        timestamp created_at
        timestamp updated_at
    }
    CATEGORIES {
        bigint category_id PK "unsigned, auto increment"
        varchar category_name UK "100"
        text description "nullable"
        timestamp created_at
        timestamp updated_at
    }
    PRODUCTS {
        bigint product_id PK "unsigned, auto increment"
        bigint category_id FK "unsigned"
        varchar product_name "150"
        varchar barcode UK "100, nullable"
        text description "nullable"
        decimal cost_price "12,2, default 0.00"
        decimal selling_price "12,2, default 0.00"
        decimal stock_quantity "12,3, default 0.000"
        decimal minimum_stock "12,3, default 0.000"
        varchar unit "30, default piece"
        varchar status "20, default active"
        timestamp created_at
        timestamp updated_at
    }
    CUSTOMERS {
        bigint customer_id PK "unsigned, auto increment"
        varchar customer_name "150"
        varchar phone "30, nullable"
        varchar email "150, nullable"
        text address "nullable"
        timestamp created_at
        timestamp updated_at
    }
    SALES {
        bigint sale_id PK "unsigned, auto increment"
        bigint customer_id FK "unsigned, nullable"
        bigint user_id FK "unsigned"
        varchar invoice_number UK "50"
        datetime sale_date "default current timestamp"
        decimal subtotal "12,2, default 0.00"
        decimal discount "12,2, default 0.00"
        decimal tax "12,2, default 0.00"
        decimal total_amount "12,2, default 0.00"
        char currency "3, default USD"
        decimal exchange_rate "12,4, default 4000.0000"
        varchar status "30, default completed"
        timestamp created_at
        timestamp updated_at
    }
    SALE_ITEMS {
        bigint sale_item_id PK "unsigned, auto increment"
        bigint sale_id FK "unsigned"
        bigint product_id FK "unsigned"
        decimal quantity "12,3"
        decimal unit_price "12,2"
        decimal unit_cost "12,2"
        decimal subtotal "12,2"
        timestamp created_at
        timestamp updated_at
    }
    PAYMENTS {
        bigint payment_id PK "unsigned, auto increment"
        bigint sale_id FK "unsigned"
        varchar payment_method "30"
        decimal amount "12,2"
        char currency "3, default USD"
        decimal exchange_rate "12,4, default 4000.0000"
        varchar payment_status "30, default completed"
        varchar transaction_reference "150, nullable"
        datetime payment_date "default current timestamp"
        text qr_payload "nullable"
        varchar provider_reference UK "100, nullable"
        datetime expires_at "nullable"
        datetime paid_at "nullable"
        timestamp created_at
        timestamp updated_at
    }
    SUPPLIERS {
        bigint supplier_id PK "unsigned, auto increment"
        varchar supplier_name "150"
        varchar contact_person "150, nullable"
        varchar phone "30, nullable"
        varchar email "150, nullable"
        text address "nullable"
        timestamp created_at
        timestamp updated_at
    }
    PURCHASES {
        bigint purchase_id PK "unsigned, auto increment"
        bigint supplier_id FK "unsigned"
        bigint user_id FK "unsigned"
        datetime purchase_date "default current timestamp"
        decimal total_amount "12,2, default 0.00"
        char currency "3, default USD"
        decimal exchange_rate "12,4, default 4000.0000"
        varchar status "30, default completed"
        timestamp created_at
        timestamp updated_at
    }
    PURCHASE_ITEMS {
        bigint purchase_item_id PK "unsigned, auto increment"
        bigint purchase_id FK "unsigned"
        bigint product_id FK "unsigned"
        decimal quantity "12,3"
        decimal unit_cost "12,2"
        decimal subtotal "12,2"
        timestamp created_at
        timestamp updated_at
    }
    STOCK_MOVEMENTS {
        bigint movement_id PK "unsigned, auto increment"
        bigint product_id FK "unsigned"
        bigint user_id FK "unsigned"
        varchar movement_type "30"
        decimal quantity "12,3"
        varchar reference_type "30, nullable"
        bigint reference_id "unsigned, nullable"
        text note "nullable"
        datetime movement_date "default current timestamp"
        timestamp created_at
        timestamp updated_at
    }
```

## Relationship guide

- One role can be assigned to many users; each user has one role.
- One category can contain many products; each product belongs to one category.
- A customer can have many sales. `sales.customer_id` is nullable, so a sale may be a walk-in sale without a saved customer.
- One user (cashier) can process many sales and record many purchases and stock movements.
- A sale contains sale-item rows. Each row points to one product and stores quantity, selling price, cost, and subtotal. This resolves the many-to-many relationship between sales and products.
- A sale can have multiple payment rows, allowing multiple tenders or payment attempts.
- A supplier can have many purchases. Each purchase has purchase-item rows that point to products and store quantity, cost, and subtotal.
- A product can have many stock movement records. Each movement also records the user who made it.
- `stock_movements.reference_type` and `reference_id` are generic source fields for sale, purchase, manual adjustment, or product records. They are not a foreign key to one specific table.

## Foreign key rules in the live database

The database has foreign keys for each relationship shown above except the generic stock-movement reference fields. The configured rules are `ON UPDATE CASCADE` and `ON DELETE RESTRICT`. Unique indexes exist on role name, username, email, category name, barcode, invoice number, and payment provider reference. Nullable unique columns may be empty for multiple records in MySQL.

The table details were read from `minimart_pos` without changing data. Laravel's starter migrations are not the source of this application schema; do not use the general migration command to recreate or reset these tables.
