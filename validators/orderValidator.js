
/**
 * Validate order data
 * @param {Object} data - The request body
 * @returns {{ valid: boolean, errors: string[] }}
 */
function validateOrder(data) {
    const errors = [];

    if (data.user_id === undefined || data.user_id === null) {
        errors.push('user_id is required');
    } else if (!Number.isInteger(data.user_id) || data.user_id <= 0) {
        errors.push('user_id must be a positive integer');
    }

    if (!data.items) {
        errors.push('items is required');
    } else if (!Array.isArray(data.items)) {
        errors.push('items must be an array');
    } else if (data.items.length === 0) {
        errors.push('items must contain at least one item');
    } else {
        data.items.forEach((item, index) => {
            if (!item.product_id) {
                errors.push(`items[${index}].product_id is required`);
            } else if (!Number.isInteger(item.product_id) || item.product_id <= 0) {
                errors.push(`items[${index}].product_id must be a positive integer`);
            }

            if (item.quantity === undefined || item.quantity === null) {
                errors.push(`items[${index}].quantity is required`);
            } else if (!Number.isInteger(item.quantity) || item.quantity <= 0) {
                errors.push(`items[${index}].quantity must be a positive integer`);
            }
        });
    }

    if (data.note !== undefined && typeof data.note !== 'string') {
        errors.push('note must be a string if provided');
    }

    return {
        valid: errors.length === 0,
        errors,
    };
}

module.exports = { validateOrder };
