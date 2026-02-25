const express = require('express');
const app = express();
const PORT = process.env.PORT || 3000;

// ─── Middleware ───────────────────────────────────────────────
app.use(express.json());

// ─── Routes ──────────────────────────────────────────────────
// Question 1: Orders API
const orderRoutes = require('./routes/orderRoutes');
app.use('/api/orders', orderRoutes);

// Question 2: Analytics Report API
const reportRoutes = require('./routes/reportRoutes');
app.use('/api/report', reportRoutes);

// Question 2: Mock External API 
const mockExternalRoutes = require('./routes/mockExternalRoutes');
app.use('/mock/external', mockExternalRoutes);

// Question 3: Notification Service API
const notificationRoutes = require('./routes/notificationRoutes');
app.use('/api/notifications', notificationRoutes);

// ─── Global Error Handler ────────────────────────────────────
app.use((err, req, res, next) => {
  console.error(`[ERROR] ${err.message}`);
  res.status(err.statusCode || 500).json({
    success: false,
    error: err.message || 'Internal Server Error',
  });
});

// ─── Start Server ────────────────────────────────────────────
app.listen(PORT, () => {
  console.log(`\n🚀 Server running on http://localhost:${PORT}`);
  console.log(`\n📌 Available endpoints:`);
  console.log(`   [Q1] POST   /api/orders          - Create a new order`);
  console.log(`   [Q1] GET    /api/orders           - List all orders`);
  console.log(`   [Q1] GET    /api/orders/:id       - Get order by ID`);
  console.log(`   [Q2] GET    /api/report           - Analytics report`);
  console.log(`   [Q3] POST   /api/notifications/send   - Send notifications`);
  console.log(`   [Q3] GET    /api/notifications/status  - Queue status\n`);
});

module.exports = app;
