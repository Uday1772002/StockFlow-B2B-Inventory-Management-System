/**
 * Authentication Middleware (Stub for Testing)
 *
 * In a real application, this would:
 * 1. Verify JWT token from Authorization header
 * 2. Look up user in database
 * 3. Attach user info to req.user
 * 4. Check permissions
 *
 * For this assignment, we're providing a simplified version
 * that can be easily replaced with a full JWT implementation.
 */

/**
 * Mock authentication - replace with real JWT verification
 *
 * Example with JWT:
 * const jwt = require('jsonwebtoken');
 * const token = req.headers.authorization?.split(' ')[1];
 * const decoded = jwt.verify(token, process.env.JWT_SECRET);
 * req.user = await User.findById(decoded.userId);
 */
const requireAuth = (req, res, next) => {
  // TEMPORARY: For testing without auth
  // In production, this should verify JWT and reject if invalid

  const authHeader = req.headers.authorization;

  if (!authHeader) {
    // For development, allow requests without auth
    // In production, this should return 401
    if (process.env.NODE_ENV === "development") {
      req.user = {
        id: "507f1f77bcf86cd799439011",
        companyId: req.params.companyId, // Use company ID from URL
        role: "admin",
      };
      return next();
    }

    return res.status(401).json({
      success: false,
      message: "Authentication required",
    });
  }

  // TODO: Implement real JWT verification
  // const token = authHeader.split(' ')[1];
  // const decoded = jwt.verify(token, process.env.JWT_SECRET);

  // For now, mock user
  req.user = {
    id: "507f1f77bcf86cd799439011",
    companyId: req.params.companyId,
    role: "admin",
  };

  next();
};

/**
 * Role-based access control
 *
 * @param {Array<String>} allowedRoles - Roles that can access this route
 */
const requireRole = (allowedRoles) => {
  return (req, res, next) => {
    if (!req.user) {
      return res.status(401).json({
        success: false,
        message: "Authentication required",
      });
    }

    if (!allowedRoles.includes(req.user.role)) {
      return res.status(403).json({
        success: false,
        message: "Insufficient permissions",
      });
    }

    next();
  };
};

module.exports = {
  requireAuth,
  requireRole,
};
