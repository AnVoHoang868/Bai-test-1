const ordersDb = require('../data/ordersDb');
const { validateOrder } = require('../validators/orderValidator');

/**
 * Create a new order
 * @param {Object} data 
 * @returns {{ success: boolean, data?: Object, errors?: string[] }}
 */
function createOrder(data) {

    const validation = validateOrder(data);
    if (!validation.valid) {
        return { success: false, errors: validation.errors };
    }

    const order = ordersDb.insert({
        user_id: data.user_id,
        items: data.items,
        note: data.note,
    });

    return { success: true, data: order };
}

/**
 * Get all orders
 * @returns {Array} All orders
 */
function getAllOrders() {
    return ordersDb.getAll();
}

/**
 * Get an order by ID
 * @param {number} id
 * @returns {Object|null}
 */
function getOrderById(id) {
    return ordersDb.getById(id) || null;
}

module.exports = { createOrder, getAllOrders, getOrderById };
