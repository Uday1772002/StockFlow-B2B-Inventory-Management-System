const Product = require("../models/Product");
const Inventory = require("../models/Inventory");
const Warehouse = require("../models/Warehouse");
const SalesHistory = require("../models/SalesHistory");
const ProductSupplier = require("../models/ProductSupplier");
const Supplier = require("../models/Supplier");

/**
 * Get Low Stock Alerts for a Company
 *
 * This endpoint analyzes inventory levels across all warehouses for a company
 * and returns products that are running low based on:
 * 1. Current stock vs. threshold
 * 2. Recent sales activity
 * 3. Calculated days until stockout
 * 4. Supplier information for reordering
 *
 * @route GET /api/companies/:companyId/alerts/low-stock
 * @access Private (requires authentication)
 *
 * @param {String} req.params.companyId - The company ID to check
 * @param {Number} req.query.daysToLookBack - Days of sales history to consider (default: 30)
 * @param {Number} req.query.minSalesVelocity - Minimum sales per day to trigger alert (default: 0.1)
 * @param {Number} req.query.limit - Maximum alerts to return (default: 100)
 */
exports.getLowStockAlerts = async (req, res) => {
  try {
    const { companyId } = req.params;

    // Extract query parameters with sensible defaults
    const daysToLookBack = parseInt(req.query.daysToLookBack) || 30;
    const minSalesVelocity = parseFloat(req.query.minSalesVelocity) || 0.1;
    const limit = parseInt(req.query.limit) || 100;

    // AUTHORIZATION CHECK
    // Make sure the authenticated user belongs to this company
    if (req.user.companyId.toString() !== companyId) {
      return res.status(403).json({
        success: false,
        message: "You do not have permission to view this company's alerts",
      });
    }

    // STEP 1: Calculate the date threshold for "recent sales activity"
    // We only care about products that have sold recently
    const salesCutoffDate = new Date();
    salesCutoffDate.setDate(salesCutoffDate.getDate() - daysToLookBack);

    // STEP 2: Find all inventory records below their threshold
    // This is our initial candidate list
    const lowStockInventory = await Inventory.find({
      companyId: companyId,
      // Current quantity is less than the threshold
      $expr: { $lt: ["$quantity", "$lowStockThreshold"] },
    })
      .populate("productId", "name sku category productType isActive")
      .populate("warehouseId", "name code")
      .lean(); // Use lean() for better performance since we don't need Mongoose documents

    if (lowStockInventory.length === 0) {
      // No low stock items - return early
      return res.status(200).json({
        success: true,
        alerts: [],
        total_alerts: 0,
        message: "No low stock alerts at this time",
      });
    }

    // STEP 3: Calculate sales velocity for each product-warehouse combination
    // We need to know how fast items are selling to predict stockout date
    const alerts = [];

    for (const inv of lowStockInventory) {
      // Skip if product is inactive or doesn't exist (edge case)
      if (!inv.productId || !inv.productId.isActive) {
        continue;
      }

      // Get sales history for this product at this warehouse
      const salesData = await SalesHistory.aggregate([
        {
          $match: {
            productId: inv.productId._id,
            warehouseId: inv.warehouseId._id,
            saleDate: { $gte: salesCutoffDate },
          },
        },
        {
          // Calculate total units sold and date range
          $group: {
            _id: null,
            totalSold: { $sum: "$quantitySold" },
            firstSale: { $min: "$saleDate" },
            lastSale: { $max: "$saleDate" },
          },
        },
      ]);

      // If no recent sales, skip this product (requirement: "only alert for products with recent sales activity")
      if (salesData.length === 0 || !salesData[0].totalSold) {
        continue;
      }

      const { totalSold, firstSale, lastSale } = salesData[0];

      // Calculate sales velocity (units per day)
      // Use the full date range of actual sales, or daysToLookBack, whichever is shorter
      const actualDaysWithSales = Math.max(
        1, // Minimum 1 day to avoid division by zero
        Math.ceil((lastSale - firstSale) / (1000 * 60 * 60 * 24)) || 1
      );

      const salesVelocity = totalSold / actualDaysWithSales;

      // Filter out slow-moving items (configurable via minSalesVelocity)
      if (salesVelocity < minSalesVelocity) {
        continue;
      }

      // STEP 4: Calculate days until stockout
      // This is a simple projection: current_stock / sales_per_day
      const daysUntilStockout =
        salesVelocity > 0 ? Math.floor(inv.quantity / salesVelocity) : null; // null means "no stockout predicted" (no sales)

      // STEP 5: Find the primary supplier for this product
      // We'll need this information for reordering
      const productSupplier = await ProductSupplier.findOne({
        productId: inv.productId._id,
        isPrimary: true,
        isActive: true,
      })
        .populate("supplierId")
        .lean();

      // If no supplier, we still include the alert but with null supplier
      let supplierInfo = null;
      if (productSupplier && productSupplier.supplierId) {
        const supplier = productSupplier.supplierId;
        supplierInfo = {
          id: supplier._id,
          name: supplier.name,
          contact_email: supplier.contactPerson?.email || "N/A",
          contact_phone: supplier.contactPerson?.phone || "N/A",
          lead_time_days: productSupplier.leadTimeDays,
          minimum_order_quantity: productSupplier.minimumOrderQuantity,
        };
      }

      // STEP 6: Build the alert object
      alerts.push({
        product_id: inv.productId._id,
        product_name: inv.productId.name,
        sku: inv.productId.sku,
        category: inv.productId.category,
        warehouse_id: inv.warehouseId._id,
        warehouse_name: inv.warehouseId.name,
        warehouse_code: inv.warehouseId.code,
        current_stock: inv.quantity,
        reserved_stock: inv.reserved || 0,
        available_stock: (inv.quantity || 0) - (inv.reserved || 0),
        threshold: inv.lowStockThreshold,
        days_until_stockout: daysUntilStockout,
        sales_velocity: Math.round(salesVelocity * 100) / 100, // Round to 2 decimals
        last_sale_date: lastSale,
        supplier: supplierInfo,
        // Severity calculation for prioritization
        severity: calculateSeverity(
          daysUntilStockout,
          inv.quantity,
          inv.lowStockThreshold
        ),
      });
    }

    // STEP 7: Sort alerts by severity (most urgent first)
    alerts.sort((a, b) => {
      // First by severity (critical > high > medium > low)
      const severityOrder = { critical: 0, high: 1, medium: 2, low: 3 };
      if (severityOrder[a.severity] !== severityOrder[b.severity]) {
        return severityOrder[a.severity] - severityOrder[b.severity];
      }
      // Then by days until stockout (sooner first)
      if (a.days_until_stockout !== null && b.days_until_stockout !== null) {
        return a.days_until_stockout - b.days_until_stockout;
      }
      // Finally by current stock (lower first)
      return a.current_stock - b.current_stock;
    });

    // STEP 8: Apply limit
    const limitedAlerts = alerts.slice(0, limit);

    // STEP 9: Return response
    return res.status(200).json({
      success: true,
      alerts: limitedAlerts,
      total_alerts: alerts.length,
      showing: limitedAlerts.length,
      metadata: {
        company_id: companyId,
        generated_at: new Date().toISOString(),
        days_analyzed: daysToLookBack,
        min_sales_velocity: minSalesVelocity,
      },
    });
  } catch (error) {
    console.error("Error generating low stock alerts:", error);

    return res.status(500).json({
      success: false,
      message: "An error occurred while generating low stock alerts",
      ...(process.env.NODE_ENV === "development" && { error: error.message }),
    });
  }
};

/**
 * Helper function to calculate alert severity
 *
 * @param {Number} daysUntilStockout - Predicted days until stock runs out
 * @param {Number} currentStock - Current quantity in stock
 * @param {Number} threshold - Low stock threshold
 * @returns {String} 'critical' | 'high' | 'medium' | 'low'
 */
function calculateSeverity(daysUntilStockout, currentStock, threshold) {
  // Critical: Will stock out in 3 days or less
  if (daysUntilStockout !== null && daysUntilStockout <= 3) {
    return "critical";
  }

  // High: Will stock out in 7 days or less, or stock is less than 25% of threshold
  if (
    (daysUntilStockout !== null && daysUntilStockout <= 7) ||
    currentStock < threshold * 0.25
  ) {
    return "high";
  }

  // Medium: Will stock out in 14 days or less, or stock is less than 50% of threshold
  if (
    (daysUntilStockout !== null && daysUntilStockout <= 14) ||
    currentStock < threshold * 0.5
  ) {
    return "medium";
  }

  // Low: Everything else
  return "low";
}

/**
 * Get Low Stock Alert Summary Statistics
 *
 * Provides a high-level overview of low stock alerts by severity
 * Useful for dashboard widgets
 *
 * @route GET /api/companies/:companyId/alerts/low-stock/summary
 * @access Private
 */
exports.getLowStockSummary = async (req, res) => {
  try {
    const { companyId } = req.params;

    // Authorization check
    if (req.user.companyId.toString() !== companyId) {
      return res.status(403).json({
        success: false,
        message: "You do not have permission to view this company's data",
      });
    }

    // Get count of low stock items by warehouse
    const lowStockByWarehouse = await Inventory.aggregate([
      {
        $match: {
          companyId: require("mongoose").Types.ObjectId(companyId),
          $expr: { $lt: ["$quantity", "$lowStockThreshold"] },
        },
      },
      {
        $lookup: {
          from: "warehouses",
          localField: "warehouseId",
          foreignField: "_id",
          as: "warehouse",
        },
      },
      {
        $unwind: "$warehouse",
      },
      {
        $group: {
          _id: "$warehouseId",
          warehouseName: { $first: "$warehouse.name" },
          count: { $sum: 1 },
          totalShortfall: {
            $sum: { $subtract: ["$lowStockThreshold", "$quantity"] },
          },
        },
      },
      {
        $sort: { count: -1 },
      },
    ]);

    return res.status(200).json({
      success: true,
      summary: {
        by_warehouse: lowStockByWarehouse,
        total_low_stock_items: lowStockByWarehouse.reduce(
          (sum, wh) => sum + wh.count,
          0
        ),
      },
    });
  } catch (error) {
    console.error("Error generating low stock summary:", error);

    return res.status(500).json({
      success: false,
      message: "An error occurred while generating the summary",
      ...(process.env.NODE_ENV === "development" && { error: error.message }),
    });
  }
};

module.exports = exports;
