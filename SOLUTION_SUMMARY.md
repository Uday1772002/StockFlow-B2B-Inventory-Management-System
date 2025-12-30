# StockFlow Backend Assignment - Solutions

## Overview

This repository contains solutions for the StockFlow B2B Inventory Management System assignment.

## Part 1: Code Review & Debugging

### Issues Found

1. No error handling
2. No input validation
3. Missing SKU uniqueness check
4. No transaction/rollback
5. Race condition vulnerability
6. Missing business logic validation
7. No authentication/authorization
8. Poor response structure
9. No idempotency
10. Hardcoded field assumptions

### Solution

Implemented corrected version with:

- MongoDB transactions for atomicity
- Express-validator for input validation
- SKU uniqueness checks
- Comprehensive error handling
- Authentication and authorization middleware
- Proper HTTP status codes and responses

**See**: [PART1_CODE_REVIEW.md](docs/PART1_CODE_REVIEW.md)

---

## Part 2: Database Design

### MongoDB Schema (9 Collections)

1. **Companies** - Multi-tenant support
2. **Users** - Role-based access control
3. **Warehouses** - Physical locations
4. **Products** - Items tracked (supports bundles)
5. **Inventory** - Product quantities per warehouse
6. **Inventory Transactions** - Audit trail of all changes
7. **Suppliers** - Vendor management
8. **Product Suppliers** - Many-to-many junction table
9. **Sales History** - For sales velocity calculations

### Key Design Decisions

- Compound unique indexes for data integrity
- Denormalized `companyId` for faster queries and sharding
- Decimal128 for precise monetary values
- Soft deletes with `isActive` flags
- Separate transactions collection for audit trail

**See**: [PART2_DATABASE_DESIGN.md](docs/PART2_DATABASE_DESIGN.md)

---

## Part 3: Low-Stock Alerts API

### Endpoint

```
GET /api/companies/:companyId/alerts/low-stock
```

### Business Logic

- **Recent Sales Filter**: Only alert for products with sales in last 30 days
- **Sales Velocity**: Calculate units sold per day to predict stockout date
- **Dynamic Thresholds**: Per-product or per-warehouse thresholds
- **Supplier Info**: Include primary supplier for reordering

### Response Format

```json
{
  "success": true,
  "alerts": [
    {
      "product_id": "123",
      "product_name": "Widget A",
      "sku": "WID-001",
      "warehouse_id": "456",
      "warehouse_name": "Main Warehouse",
      "current_stock": 5,
      "threshold": 20,
      "days_until_stockout": 12,
      "supplier": {
        "id": "789",
        "name": "Supplier Corp",
        "contact_email": "orders@supplier.com"
      }
    }
  ],
  "total_alerts": 1
}
```

**See**: [PART3_API_IMPLEMENTATION.md](docs/PART3_API_IMPLEMENTATION.md)

---

## Implementation Files

### Controllers

- `src/controllers/alertController.js` - Low-stock alerts endpoint

### Models

- `src/models/Product.js`
- `src/models/Inventory.js`
- `src/models/SalesHistory.js`
- `src/models/Supplier.js`

### Routes

- `src/routes/alertRoutes.js`

### Middleware

- `src/middleware/auth.js`

---

## Questions Identified

1. Multi-warehouse stock allocation strategy?
2. Bundle inventory behavior?
3. Historical data retention policy?
4. Real-time vs batch processing for alerts?
5. Threshold configuration approach?
6. Multi-currency support requirements?
7. Stock reservation timing?
8. Serial number tracking needs?
9. Supplier lead time factors?
10. Permission granularity details?

---

## Tech Stack

- **Runtime**: Node.js
- **Framework**: Express.js
- **Database**: MongoDB with Mongoose ODM
- **Validation**: express-validator
- **Authentication**: JWT (assumed)

---

## Setup & Installation

```bash
# Install dependencies
npm install

# Configure environment
cp .env.example .env
# Edit .env with your MongoDB connection string

# Start server
npm start

# Development mode
npm run dev
```

---

## Time Spent

- Part 1: 30 minutes
- Part 2: 25 minutes
- Part 3: 35 minutes
- **Total**: 90 minutes
