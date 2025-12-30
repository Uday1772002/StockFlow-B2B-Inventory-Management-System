# Part 1: Code Review & Debugging

## Issues Identified

1. **No Error Handling** - Any failure crashes the endpoint
2. **No Input Validation** - Missing required fields cause undefined errors
3. **Missing SKU Uniqueness Check** - Duplicate SKUs violate business requirement
4. **No Transaction/Rollback** - If second commit fails, orphaned product with no inventory
5. **Race Condition** - Concurrent requests with same SKU both get inserted
6. **Missing Business Logic Validation** - No checks for negative prices, warehouse existence
7. **No Authentication/Authorization** - Anyone can create products
8. **Poor Response** - Doesn't return created product details
9. **No Idempotency** - Double-clicks create duplicates
10. **Hardcoded Assumptions** - Assumes all products have initial_quantity

## Corrected Implementation

## Corrected Implementation

```javascript
const Product = require("../models/Product");
const Inventory = require("../models/Inventory");
const Warehouse = require("../models/Warehouse");
const { validationResult } = require("express-validator");
const mongoose = require("mongoose");

exports.createProduct = async (req, res) => {
  const session = await mongoose.startSession();

  try {
    // 1. Validate input
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({
        success: false,
        errors: errors.array(),
      });
    }

    const { name, sku, price, warehouseId, initialQuantity } = req.body;
    const companyId = req.user.companyId;

    // 2. Verify warehouse exists and belongs to company
    const warehouse = await Warehouse.findOne({
      _id: warehouseId,
      companyId: companyId,
      isActive: true,
    });

    if (!warehouse) {
      return res.status(404).json({
        success: false,
        message: "Warehouse not found",
      });
    }

    // 3. Check SKU uniqueness
    const existingProduct = await Product.findOne({
      sku: sku.toUpperCase(),
      companyId: companyId,
    });

    if (existingProduct) {
      return res.status(409).json({
        success: false,
        message: `SKU '${sku}' already exists`,
      });
    }

    // 4. Start transaction
    session.startTransaction();

    // 5. Create product
    const product = new Product({
      name: name.trim(),
      sku: sku.toUpperCase(),
      price: price,
      companyId: companyId,
      createdBy: req.user.id,
    });

    await product.save({ session });

    // 6. Create inventory record (if quantity provided)
    let inventory = null;
    if (initialQuantity !== undefined && initialQuantity !== null) {
      inventory = new Inventory({
        productId: product._id,
        warehouseId: warehouseId,
        quantity: initialQuantity,
      });

      await inventory.save({ session });
    }

    // 7. Commit transaction
    await session.commitTransaction();

    // 8. Return success
    return res.status(201).json({
      success: true,
      message: "Product created successfully",
      data: {
        product: product,
        inventory: inventory,
      },
    });
  } catch (error) {
    // Rollback on error
    await session.abortTransaction();

    console.error("Error creating product:", error);

    if (error.code === 11000) {
      return res.status(409).json({
        success: false,
        message: "Duplicate SKU",
      });
    }

    return res.status(500).json({
      success: false,
      message: "Error creating product",
    });
  } finally {
    session.endSession();
  }
};
```

## Validation Middleware

```javascript
const { body } = require("express-validator");

exports.validateCreateProduct = [
  body("name")
    .trim()
    .notEmpty()
    .withMessage("Product name is required")
    .isLength({ max: 200 }),

  body("sku")
    .trim()
    .notEmpty()
    .withMessage("SKU is required")
    .isLength({ max: 50 })
    .matches(/^[A-Z0-9-_]+$/i),

  body("price")
    .notEmpty()
    .isFloat({ min: 0.01 })
    .withMessage("Price must be positive")
    .custom((value) => {
      const decimalPlaces = (value.toString().split(".")[1] || "").length;
      if (decimalPlaces > 2) throw new Error("Max 2 decimal places");
      return true;
    }),

  body("warehouseId")
    .notEmpty()
    .isMongoId()
    .withMessage("Invalid warehouse ID"),

  body("initialQuantity")
    .optional()
    .isInt({ min: 0 })
    .withMessage("Quantity must be non-negative"),
];
```
