const express = require('express');
const router = express.Router();
const alertController = require('../controllers/alertController');

/**
 * @route   GET /api/companies/:companyId/alerts/low-stock
 * @desc    Get low stock alerts for a company with supplier information
 * @access  Private
 * @query   daysToLookBack (Number) - Days of sales history (default: 30)
 * @query   minSalesVelocity (Number) - Min sales/day to include (default: 0.1)
 * @query   limit (Number) - Max alerts to return (default: 100)
 */
router.get(
  '/:companyId/alerts/low-stock',
  // authMiddleware.requireAuth,  // Uncomment when auth is implemented
  alertController.getLowStockAlerts
);

/**
 * @route   GET /api/companies/:companyId/alerts/low-stock/summary
 * @desc    Get summary statistics of low stock alerts
 * @access  Private
 */
router.get(
  '/:companyId/alerts/low-stock/summary',
  // authMiddleware.requireAuth,  // Uncomment when auth is implemented
  alertController.getLowStockSummary
);

module.exports = router;
