

const orderService = require('../services/orderService');

/**
 * POST /api/orders — Create a new order
 */
function createOrder(req, res, next) {
    try {
        const result = orderService.createOrder(req.body);

        if (!result.success) {
            return res.status(400).json({
                success: false,
                message: 'Validation failed',
                errors: result.errors,
            });
        }

        return res.status(201).json({
            success: true,
            message: 'Order created successfully',
            data: result.data,
        });
    } catch (error) {
        next(error);
    }
}

/**
 * GET /api/orders — Get all orders
 */
function getAllOrders(req, res, next) {
    try {
        const orders = orderService.getAllOrders();
        return res.status(200).json({
            success: true,
            count: orders.length,
            data: orders,
        });
    } catch (error) {
        next(error);
    }
}

/**
 * GET /api/orders/:id — Get order by ID
 */
function getOrderById(req, res, next) {
    try {
        const id = parseInt(req.params.id, 10);

        if (isNaN(id)) {
            return res.status(400).json({
                success: false,
                message: 'Invalid order ID — must be an integer',
            });
        }

        const order = orderService.getOrderById(id);

        if (!order) {
            return res.status(404).json({
                success: false,
                message: `Order with ID ${id} not found`,
            });
        }

        return res.status(200).json({
            success: true,
            data: order,
        });
    } catch (error) {
        next(error);
    }
}

module.exports = { createOrder, getAllOrders, getOrderById };
