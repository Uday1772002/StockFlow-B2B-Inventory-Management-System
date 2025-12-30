const express = require("express");

const connectDB = require("./config/database");
const alertRoutes = require("./routes/alertRoutes");

/**
 * StockFlow Inventory Management System
 * Main application server
 */

const app = express();

// Connect to MongoDB
connectDB();

// Middleware
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Request logging middleware (simple version)
app.use((req, res, next) => {
  console.log(`${new Date().toISOString()} - ${req.method} ${req.path}`);
  next();
});

// API Routes
app.use("/api/companies", alertRoutes);

// 404 handler
app.use((req, res) => {
  res.status(404).json({
    success: false,
    message: "Route not found",
    path: req.path,
  });
});

// Global error handler
app.use((err, req, res, next) => {
  console.error("Unhandled error:", err);

  res.status(err.status || 500).json({
    success: false,
    message: err.message || "Internal server error",
  });
});

// Start server
const PORT = 3000;
const server = app.listen(PORT, () => {
  console.log(`\n🚀 StockFlow API Server`);
  console.log(`📡 Listening on port ${PORT}`);
  console.log(`\n📚 API Documentation:`);
  console.log(`   GET  /api/companies/:companyId/alerts/low-stock`);
  console.log(`   GET  /api/companies/:companyId/alerts/low-stock/summary\n`);
});

// Graceful shutdown
process.on("SIGTERM", () => {
  console.log("SIGTERM signal received: closing HTTP server");
  server.close(() => {
    console.log("HTTP server closed");
    process.exit(0);
  });
});

module.exports = app;
