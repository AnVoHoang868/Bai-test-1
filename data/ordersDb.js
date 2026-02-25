const orders = [];
let nextId = 1;

/**
 * Get all orders
 * @returns {Array} All stored orders
 */
function getAll() {
    return orders;
}

/**
 * Get order by ID
 * @param {number} id
 * @returns {Object|undefined}
 */
function getById(id) {
    return orders.find((order) => order.id === id);
}

/**
 * Insert a new order
 * @param {Object} orderData 
 * @returns {Object} 
 */
function insert(orderData) {
    const order = {
        id: nextId++,
        user_id: orderData.user_id,
        items: orderData.items,
        note: orderData.note || null,
        status: 'pending',
        created_at: new Date().toISOString(),
    };
    orders.push(order);
    return order;
}

module.exports = { getAll, getById, insert };
