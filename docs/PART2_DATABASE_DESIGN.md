# Part 2: Database Design

## MongoDB Schema Design

### 1. Companies Collection

```javascript
{
  _id: ObjectId,
  name: String,
  email: String,
  phone: String,
  address: {
    street: String,
    city: String,
    state: String,
    zipCode: String,
    country: String
  },
  subscription: {
    plan: String,
    status: String,
    expiresAt: Date
  },
  settings: {
    currency: String,
    timezone: String,
    lowStockAlertEmail: String
  },
  isActive: Boolean,
  createdAt: Date,
  updatedAt: Date
}
```

**Indexes**: `{ email: 1 }` (unique)

---

### 2. Users Collection

```javascript
{
  _id: ObjectId,
  companyId: ObjectId,       // ref: Companies
  email: String,
  passwordHash: String,
  name: {
    first: String,
    last: String
  },
  role: String,              // "admin", "manager", "viewer", "warehouse_staff"
  permissions: [String],
  lastLogin: Date,
  isActive: Boolean,
  createdAt: Date,
  updatedAt: Date
}
```

**Indexes**: `{ companyId: 1, email: 1 }` (unique compound), `{ companyId: 1, role: 1 }`

---

### 3. Warehouses Collection

```javascript
{
  _id: ObjectId,
  companyId: ObjectId,       // ref: Companies
  name: String,
  code: String,              // "WH-001"
  address: {
    street: String,
    city: String,
    state: String,
    zipCode: String,
    country: String,
    coordinates: {
      latitude: Number,
      longitude: Number
    }
  },
  manager: {
    name: String,
    phone: String,
    email: String
  },
  isActive: Boolean,
  createdAt: Date,
  updatedAt: Date
}
```

**Indexes**: `{ companyId: 1, isActive: 1 }`, `{ companyId: 1, code: 1 }` (unique)

---

### 4. Products Collection

```javascript
{
  _id: ObjectId,
  companyId: ObjectId,       // ref: Companies
  name: String,
  sku: String,               // Unique per company
  description: String,
  category: String,
  productType: String,       // "simple", "bundle", "service"

  // Pricing
  price: Decimal128,
  cost: Decimal128,

  // Bundle configuration (if productType === "bundle")
  bundleItems: [{
    productId: ObjectId,
    quantity: Number
  }],

  // Stock management
  lowStockThreshold: Number,
  reorderPoint: Number,
  reorderQuantity: Number,

  // Metadata
  barcode: String,
  tags: [String],

  createdBy: ObjectId,
  isActive: Boolean,
  createdAt: Date,
  updatedAt: Date
}
```

**Indexes**: `{ companyId: 1, sku: 1 }` (unique), `{ companyId: 1, isActive: 1 }`, `{ barcode: 1 }`

---

### 5. Inventory Collection

```javascript
{
  _id: ObjectId,
  productId: ObjectId,       // ref: Products
  warehouseId: ObjectId,     // ref: Warehouses
  companyId: ObjectId,       // Denormalized for faster queries

  // Stock levels
  quantity: Number,
  reserved: Number,
  available: Number,         // quantity - reserved (calculated)

  // Location within warehouse
  location: {
    aisle: String,
    shelf: String,
    bin: String
  },

  // Thresholds
  lowStockThreshold: Number,
  reorderPoint: Number,

  // Last activity
  lastRestocked: Date,
  lastSold: Date,

  createdAt: Date,
  updatedAt: Date
}
```

**Indexes**: `{ productId: 1, warehouseId: 1 }` (unique), `{ companyId: 1, quantity: 1 }`, `{ available: 1 }`

---

### 6. Inventory Transactions Collection

```javascript
{
  _id: ObjectId,
  companyId: ObjectId,
  productId: ObjectId,
  warehouseId: ObjectId,

  // Transaction details
  type: String,              // "restock", "sale", "return", "adjustment", "transfer", "damage"
  quantity: Number,          // Positive for additions, negative for deductions
  previousQuantity: Number,
  newQuantity: Number,

  // Transfer-specific
  fromWarehouseId: ObjectId,
  toWarehouseId: ObjectId,

  // Context
  reason: String,
  referenceType: String,
  referenceId: ObjectId,

  // Who did it
  performedBy: ObjectId,

  timestamp: Date,
  createdAt: Date
}
```

**Indexes**: `{ productId: 1, timestamp: -1 }`, `{ companyId: 1, timestamp: -1 }`, `{ referenceType: 1, referenceId: 1 }`

---

### 7. Suppliers Collection

```javascript
{
  _id: ObjectId,
  companyId: ObjectId,
  name: String,
  code: String,              // "SUP-001"

  // Contact info
  contactPerson: {
    name: String,
    email: String,
    phone: String,
    position: String
  },
  address: {
    street: String,
    city: String,
    state: String,
    zipCode: String,
    country: String
  },

  // Business terms
  paymentTerms: String,      // "Net 30", "COD"
  currency: String,
  minimumOrderAmount: Number,

  // Performance tracking
  leadTime: {
    min: Number,
    max: Number,
    average: Number
  },
  rating: Number,            // 1-5 stars

  isActive: Boolean,
  isPreferred: Boolean,

  notes: String,
  createdAt: Date,
  updatedAt: Date
}
```

**Indexes**: `{ companyId: 1, isActive: 1 }`, `{ companyId: 1, code: 1 }` (unique)

---

### 8. Product Suppliers Collection (Junction Table)

```javascript
{
  _id: ObjectId,
  companyId: ObjectId,
  productId: ObjectId,
  supplierId: ObjectId,

  // Supplier-specific pricing
  supplierSku: String,
  unitCost: Decimal128,
  minimumOrderQuantity: Number,

  // Ordering info
  leadTimeDays: Number,
  isPrimary: Boolean,
  priority: Number,          // 1 = first choice, 2 = backup

  isActive: Boolean,
  lastOrderedAt: Date,

  createdAt: Date,
  updatedAt: Date
}
```

**Indexes**: `{ productId: 1, supplierId: 1 }` (unique), `{ isPrimary: 1, isActive: 1 }`

---

### 9. Sales History Collection

```javascript
{
  _id: ObjectId,
  companyId: ObjectId,
  productId: ObjectId,
  warehouseId: ObjectId,

  // Sale details
  quantitySold: Number,
  salePrice: Decimal128,
  saleDate: Date,

  // Context
  orderId: ObjectId,
  customerId: ObjectId,

  // Aggregate helpers
  year: Number,
  month: Number,
  week: Number,

  createdAt: Date
}
```

**Indexes**: `{ productId: 1, saleDate: -1 }`, `{ companyId: 1, saleDate: -1 }`, `{ year: 1, month: 1 }`

---

## Schema Relationships

```
Companies (1:N) → Users
Companies (1:N) → Warehouses
Companies (1:N) → Products
Companies (1:N) → Suppliers

Products (N:M) → Warehouses (through Inventory)
Products (1:N) → Sales History
Products (N:M) → Suppliers (through Product Suppliers)
Products (1:N) → Inventory Transactions

Inventory (1:1) → Product + Warehouse (unique combination)
```

---

## Questions for Product Team

1. **Multi-Warehouse Stock Allocation**: When a customer orders a product available in multiple warehouses, how do we decide which warehouse ships? (Nearest to customer? Most stock? Warehouse priority?)

2. **Bundle Inventory Behavior**: When someone orders a bundle, do we deduct from bundle inventory or component inventory? Can bundles have their own SKU?

3. **Historical Data Retention**: How long should we keep inventory transactions and sales history?

4. **Real-Time vs. Batch Processing**: Should low-stock alerts be calculated in real-time on every inventory change, or batch-calculated every 15 minutes?

5. **Threshold Configuration**: Who sets low stock thresholds? System default, per product, per product-warehouse, or ML-based on sales patterns?

6. **Multi-Currency Support**: Do we support multiple currencies per company for international suppliers? Currency conversion?

7. **Stock Reservations**: When should stock be reserved? (Cart? Order placed? Payment confirmed?) Time limit on reservations?

8. **Serial Number Tracking**: For high-value items, do we track individual serial numbers and warranties?

9. **Supplier Lead Time**: For "days until stockout" calculation, do we factor in supplier lead time, shipping time, weekends, and holidays?

10. **Permission Granularity**: Can warehouse staff only see their warehouse? Can managers see all? Who approves cross-warehouse transfers?

---

## Design Decisions

1. **MongoDB Choice**: Flexibility for varying product attributes, horizontal scaling for multi-tenancy, easy schema evolution

2. **Denormalization**: Store `companyId` in Inventory for faster queries and sharding by tenant

3. **Separate Transactions Collection**: Audit trail for compliance, debugging, and analytics

4. **Compound Unique Indexes**: Prevents duplicate records and improves query performance

5. **Decimal128 for Money**: Avoids floating-point errors ($19.99 × 3 = $59.97, not $59.96999...)

6. **Soft Deletes**: Never hard-delete products/warehouses/suppliers to preserve historical integrity

7. **Timestamps Everywhere**: Required for auditing, debugging, and compliance

8. **Reserved Field**: Prevents overselling by tracking stock reserved for pending orders

---

## Scalability Considerations

- **Sharding**: Shard by `companyId` for tenant isolation
- **Indexes**: Compound indexes prioritize `companyId` first for multi-tenancy
- **Read Replicas**: Reports run on secondaries, real-time operations hit primary
- **Archival**: Archive transactions older than 2 years to separate database

```javascript
{
  _id: ObjectId,
  productId: ObjectId,       // ref: Products
  warehouseId: ObjectId,     // ref: Warehouses
  companyId: ObjectId,       // Denormalized for faster queries

  // Stock levels
  quantity: Number,          // Current available quantity
  reserved: Number,          // Reserved for pending orders
  available: Number,         // quantity - reserved (calculated/indexed)

  // Location within warehouse
  location: {
    aisle: String,           // "A"
    shelf: String,           // "12"
    bin: String              // "C"
  },

  // Thresholds (can override product defaults)
  lowStockThreshold: Number,
  reorderPoint: Number,

  // Last activity
  lastRestocked: Date,
  lastSold: Date,

  createdAt: Date,
  updatedAt: Date
}
```

**Indexes**:

```javascript
{ productId: 1, warehouseId: 1 }  // unique compound - one record per product-warehouse
{ companyId: 1, quantity: 1 }     // for low stock queries
{ companyId: 1, warehouseId: 1 }
{ available: 1 }                   // for "can fulfill order" checks
```

**Why This Design?**:

- One record per product-warehouse combination (requirement met)
- `reserved` field prevents overselling
- `available` field (quantity - reserved) speeds up order fulfillment
- Location tracking helps warehouse staff find items quickly

---

## 6. Inventory Transactions Collection

**Purpose**: Audit trail of all inventory changes. Critical for tracking "when inventory levels change" (requirement).

```javascript
{
  _id: ObjectId,
  companyId: ObjectId,
  productId: ObjectId,       // ref: Products
  warehouseId: ObjectId,     // ref: Warehouses

  // Transaction details
  type: String,              // "restock", "sale", "return", "adjustment", "transfer", "damage"
  quantity: Number,          // Positive for additions, negative for deductions
  previousQuantity: Number,  // Quantity before transaction
  newQuantity: Number,       // Quantity after transaction

  // Transfer-specific (if type === "transfer")
  fromWarehouseId: ObjectId, // Source warehouse
  toWarehouseId: ObjectId,   // Destination warehouse

  // Context
  reason: String,            // "Customer order #123", "Damaged in transit"
  referenceType: String,     // "order", "purchase_order", "manual"
  referenceId: ObjectId,     // Links to Order, PurchaseOrder, etc.

  // Who did it
  performedBy: ObjectId,     // ref: Users

  timestamp: Date,           // When it happened
  createdAt: Date
}
```

**Indexes**:

```javascript
{ productId: 1, timestamp: -1 }      // For transaction history
{ companyId: 1, timestamp: -1 }
{ warehouseId: 1, timestamp: -1 }
{ referenceType: 1, referenceId: 1 } // Find transactions for an order
{ timestamp: -1 }                     // Recent activity
```

**Why This Design?**:

- Immutable log - never update, only insert
- Enables complete audit trail and reporting
- Can reconstruct inventory at any point in time
- `previousQuantity` and `newQuantity` catch discrepancies
- Transfer tracking between warehouses

---

## 7. Suppliers Collection

**Purpose**: Companies that provide products to your customers.

```javascript
{
  _id: ObjectId,
  companyId: ObjectId,       // ref: Companies (which company uses this supplier)
  name: String,              // "Tech Distributors LLC"
  code: String,              // "SUP-001"

  // Contact info
  contactPerson: {
    name: String,
    email: String,
    phone: String,
    position: String
  },
  address: {
    street: String,
    city: String,
    state: String,
    zipCode: String,
    country: String
  },

  // Business terms
  paymentTerms: String,      // "Net 30", "COD", "Net 60"
  currency: String,          // "USD"
  minimumOrderAmount: Number,

  // Performance tracking
  leadTime: {
    min: Number,             // Days
    max: Number,
    average: Number
  },
  rating: Number,            // 1-5 stars

  // Status
  isActive: Boolean,
  isPreferred: Boolean,      // Flag preferred suppliers

  notes: String,             // Internal notes
  createdAt: Date,
  updatedAt: Date
}
```

**Indexes**:

```javascript
{ companyId: 1, isActive: 1 }
{ companyId: 1, code: 1 }  // unique
{ isPreferred: 1 }
```

**Why This Design?**:

- Each company has their own supplier relationships
- Lead time tracking enables reorder calculations
- Rating system for supplier performance
- Payment terms critical for cash flow management

---

## 8. Product Suppliers Collection (Junction Table)

**Purpose**: Links products to their suppliers. A product can have multiple suppliers (competitive pricing).

```javascript
{
  _id: ObjectId,
  companyId: ObjectId,
  productId: ObjectId,       // ref: Products
  supplierId: ObjectId,      // ref: Suppliers

  // Supplier-specific pricing
  supplierSku: String,       // Supplier's SKU for this product
  unitCost: Decimal128,      // What supplier charges
  minimumOrderQuantity: Number,

  // Ordering info
  leadTimeDays: Number,      // How long this supplier takes
  isPrimary: Boolean,        // Primary supplier for this product
  priority: Number,          // 1 = first choice, 2 = backup, etc.

  // Status
  isActive: Boolean,
  lastOrderedAt: Date,

  createdAt: Date,
  updatedAt: Date
}
```

**Indexes**:

```javascript
{ productId: 1, supplierId: 1 }  // unique compound
{ companyId: 1, productId: 1 }
{ supplierId: 1 }
{ isPrimary: 1, isActive: 1 }
```

**Why This Design?**:

- Many-to-many relationship between products and suppliers
- Same product from different suppliers at different prices
- `isPrimary` enables automatic supplier selection
- Lead time per supplier-product combo for accurate reordering

---

## 9. Sales History Collection

**Purpose**: Track product sales for "recent sales activity" requirement in low-stock alerts.

```javascript
{
  _id: ObjectId,
  companyId: ObjectId,
  productId: ObjectId,       // ref: Products
  warehouseId: ObjectId,     // ref: Warehouses

  // Sale details
  quantitySold: Number,
  salePrice: Decimal128,     // Actual price sold at (may differ from base price)
  saleDate: Date,

  // Context
  orderId: ObjectId,         // ref: Orders (if you have order system)
  customerId: ObjectId,      // ref: Customers

  // Aggregate helper (for performance)
  year: Number,              // 2025
  month: Number,             // 1-12
  week: Number,              // 1-52

  createdAt: Date
}
```

**Indexes**:

```javascript
{ productId: 1, saleDate: -1 }
{ companyId: 1, saleDate: -1 }
{ warehouseId: 1, saleDate: -1 }
{ year: 1, month: 1 }           // For monthly reports
```

**Why This Design?**:

- Separate from Inventory Transactions for better query performance
- Year/month/week fields enable fast aggregation queries
- Can calculate "days until stockout" from sales velocity
- Historical data for demand forecasting

---

## 10. Low Stock Alerts Collection (Optional Optimization)

**Purpose**: Pre-computed low stock alerts to speed up the API endpoint.

```javascript
{
  _id: ObjectId,
  companyId: ObjectId,
  productId: ObjectId,
  warehouseId: ObjectId,

  currentStock: Number,
  threshold: Number,
  daysUntilStockout: Number,  // Calculated from sales velocity

  // Recent sales info
  recentSalesVelocity: Number, // Units per day
  lastSaleDate: Date,

  // Supplier info (denormalized for performance)
  primarySupplier: {
    id: ObjectId,
    name: String,
    contactEmail: String,
    leadTimeDays: Number
  },

  // Alert status
  isAcknowledged: Boolean,
  acknowledgedBy: ObjectId,    // ref: Users
  acknowledgedAt: Date,

  calculatedAt: Date,          // When this alert was computed
  createdAt: Date,
  updatedAt: Date
}
```

**Indexes**:

```javascript
{ companyId: 1, isAcknowledged: 1 }
{ calculatedAt: 1 }  // For cleanup of old alerts
```

**Why This Design?**:

- Materialized view for performance (calculate once, read many times)
- Background job recalculates every 15 minutes
- `isAcknowledged` prevents alert fatigue
- Denormalized supplier info avoids joins in API response

---

## Schema Relationships Diagram

```
┌──────────────┐
│  Companies   │
└──────┬───────┘
       │ 1:N
       ├─────────────┐
       │             │
       │ 1:N         │ 1:N
┌──────▼───────┐ ┌──▼────────────┐
│    Users     │ │  Warehouses   │
└──────────────┘ └───────┬───────┘
                         │
                         │ 1:N
       ┌─────────────────┤
       │ 1:N              │
┌──────▼───────┐         │
│   Products   │         │
└──┬────┬──────┘         │
   │    │                │
   │    │ N:M            │
   │    └────────────────┼──────────────┐
   │                     │              │
   │ 1:N                 │ 1:1          │ N:M
┌──▼────────────┐  ┌─────▼──────┐  ┌───▼───────────────┐
│ Sales History │  │ Inventory  │  │ Product Suppliers │
└───────────────┘  └─────┬──────┘  └────┬──────────────┘
                         │               │
                         │ 1:N           │ N:1
                   ┌─────▼─────────┐     │
                   │  Inventory    │     │
                   │  Transactions │     │
                   └───────────────┘     │
                                         │
                                    ┌────▼────────┐
                                    │  Suppliers  │
                                    └─────────────┘
```

---

## Critical Questions for Product Team

### 1. **Multi-Warehouse Stock Allocation**

**Question**: When a customer orders a product that's available in multiple warehouses, how do we decide which warehouse to ship from?

- Nearest to customer?
- Most stock?
- Warehouse priority?
- Manual selection by staff?

**Impact**: Affects inventory reservation logic and order fulfillment algorithm.

---

### 2. **Bundle Inventory Behavior**

**Question**: When someone orders a bundle:

- Do we deduct from bundle inventory or component inventory?
- Can bundles have their own SKU and tracking?
- What if a component is out of stock?

**Example**: "Gaming Setup" bundle contains monitor + keyboard + mouse. Do we track 5 bundles in stock, or track components separately?

**Impact**: Major schema design decision - affects Inventory collection structure.

---

### 3. **Historical Data Retention**

**Question**: How long should we keep:

- Inventory transactions?
- Sales history?
- Deleted products?

**Impact**: Database size and query performance. MongoDB can grow large fast.

---

### 4. **Real-Time vs. Batch Processing**

**Question**: Should low-stock alerts be:

- Calculated in real-time on every inventory change?
- Batch-calculated every 15 minutes?
- Hybrid (critical items real-time, others batch)?

**Impact**: System complexity and performance characteristics.

---

### 5. **Threshold Configuration**

**Question**: Low stock thresholds - who sets them?

- System default?
- Per product?
- Per product-warehouse combination?
- Per product category?
- Machine learning based on sales patterns?

**Impact**: Schema design for threshold storage and alert calculation logic.

---

### 6. **Multi-Currency Support**

**Question**: Do we support:

- Multiple currencies per company? (international suppliers)
- Currency conversion?
- Price history in different currencies?

**Impact**: Whether to use Decimal128 or embedded currency objects.

---

### 7. **Stock Reservations**

**Question**: When should stock be reserved?

- When customer adds to cart?
- When order is placed but not paid?
- Only when payment confirmed?
- Time limit on reservations (30 minute timeout)?

**Impact**: `reserved` field logic and potential race conditions.

---

### 8. **Serial Number Tracking**

**Question**: For high-value items (laptops, phones):

- Track individual serial numbers?
- Warranty management?
- Return tracking by serial?

**Impact**: Need separate `SerialNumbers` collection if yes.

---

### 9. **Supplier Lead Time**

**Question**: For "days until stockout" calculation:

- Do we factor in supplier lead time?
- What about shipping time?
- Weekends and holidays?

**Impact**: Calculation complexity in alerts API.

---

### 10. **Permission Granularity**

**Question**: Access control levels:

- Can warehouse staff only see their warehouse?
- Can managers see all warehouses?
- Cross-warehouse transfers - who approves?

**Impact**: Query filters and authorization middleware.

---

## Design Decisions & Justifications

### 1. **Why MongoDB?** ✅

**Decision**: Use MongoDB despite relational nature of inventory systems.

**Justification**:

- **Flexibility**: Product attributes vary wildly (electronics vs food vs clothing)
- **Embedded Documents**: Addresses, supplier info naturally nest
- **Horizontal Scaling**: B2B SaaS grows company-by-company
- **Schema Evolution**: Easier to add fields as business evolves
- **JSON-Native**: Great for REST APIs and JavaScript ecosystem

**Trade-off**: Lost ACID transactions across collections (MongoDB has them now, but more limited than PostgreSQL).

---

### 2. **Denormalization in Several Places** ✅

**Decision**: Store `companyId` in Inventory, even though Product has it.

**Justification**:

- **Query Performance**: Avoid joins - can query inventory by company directly
- **Sharding**: Can shard by `companyId` for multi-tenancy isolation
- **Access Control**: Faster permission checks

**Trade-off**: Data duplication - must keep in sync.

---

### 3. **Separate Inventory Transactions Collection** ✅

**Decision**: Don't just update Inventory.quantity - log every change.

**Justification**:

- **Audit Compliance**: Many industries require change tracking
- **Debugging**: "Why did stock level change?" questions answered immediately
- **Analytics**: Sales trends, loss analysis, forecasting
- **Reconciliation**: Catch discrepancies between expected and actual stock

**Trade-off**: More writes, larger database size.

---

### 4. **Compound Unique Indexes** ✅

**Decision**: `{ productId: 1, warehouseId: 1 }` unique in Inventory.

**Justification**:

- **Data Integrity**: Prevents duplicate records
- **Performance**: These queries are very common
- **Upsert Operations**: Enables safe concurrent updates

---

### 5. **Decimal128 for Money** ✅

**Decision**: Use `Decimal128` instead of `Number` for prices and costs.

**Justification**:

- **Precision**: Avoids floating-point errors (0.1 + 0.2 !== 0.3 in binary)
- **Financial Accuracy**: Critical for billing and reporting
- **MongoDB Native**: Better than storing cents as integers

**Example**: $19.99 \* 3 = $59.97 (not $59.96999999...)

---

### 6. **Soft Deletes with isActive** ✅

**Decision**: Never hard-delete Products, Warehouses, Suppliers.

**Justification**:

- **Historical Integrity**: Past transactions reference these records
- **Reporting**: "Show me sales from last year" needs old products
- **Regulatory**: Some industries forbid data deletion
- **Undo**: Easy to reactivate accidentally deleted items

**Trade-off**: Queries must filter `isActive: true`.

---

### 7. **Timestamps on Everything** ✅

**Decision**: Every collection has `createdAt` and `updatedAt`.

**Justification**:

- **Debugging**: "When was this product added?"
- **Auditing**: Required for compliance
- **Analytics**: Time-series analysis
- **Mongoose Benefit**: Automatic with `timestamps: true` option

---

### 8. **Materialized View for Alerts** ✅

**Decision**: Pre-calculate alerts in separate collection.

**Justification**:

- **Performance**: Dashboard loads in <100ms instead of 5s
- **Complex Calculations**: Sales velocity, stockout prediction computed once
- **API Simplicity**: Endpoint just reads pre-computed data

**Trade-off**: Eventual consistency - alerts may be a few minutes stale.

---

## Scalability Considerations

### Indexing Strategy

- **Compound Indexes**: Most queries filter by `companyId` first (multi-tenancy)
- **Covered Queries**: Common queries return only indexed fields
- **Partial Indexes**: Index only active records to save space

### Sharding Plan

```javascript
// Shard by companyId for tenant isolation
sh.shardCollection("stockflow.products", { companyId: 1, _id: 1 });
sh.shardCollection("stockflow.inventory", { companyId: 1, _id: 1 });
```

### Read Replicas

- Reports run on secondary nodes
- Real-time operations hit primary

### Archival Strategy

- Archive transactions > 2 years old to separate database
- Keep aggregated monthly summaries

---

## MongoDB Schema Files

Ready to implement in code:

```javascript
// See: /src/models/Company.js
// See: /src/models/User.js
// See: /src/models/Warehouse.js
// See: /src/models/Product.js
// See: /src/models/Inventory.js
// See: /src/models/InventoryTransaction.js
// See: /src/models/Supplier.js
// See: /src/models/ProductSupplier.js
// See: /src/models/SalesHistory.js
```

These models are implemented in the next section with full Mongoose schemas.
