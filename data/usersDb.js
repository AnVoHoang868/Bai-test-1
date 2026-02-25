
const users = [
    { id: 1, name: 'Alice', last_login: '2025-10-10' },
    { id: 2, name: 'Bob', last_login: '2025-10-11' },
    { id: 3, name: 'Charlie', last_login: '2025-10-12' },
];

/**
 * Get all users (simulates a DB query)
 * @returns {Promise<Array>} 
 */
async function getAllUsers() {
    return new Promise((resolve) => {
        setTimeout(() => resolve([...users]), 10);
    });
}

/**
 * Get user by ID
 * @param {number} id
 * @returns {Promise<Object|undefined>}
 */
async function getUserById(id) {
    return new Promise((resolve) => {
        setTimeout(() => resolve(users.find((u) => u.id === id)), 10);
    });
}

module.exports = { getAllUsers, getUserById };
