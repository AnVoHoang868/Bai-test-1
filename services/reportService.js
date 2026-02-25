const usersDb = require('../data/usersDb');

const EXTERNAL_API_BASE = `http://localhost:${process.env.PORT || 3000}/mock/external`;
const REQUEST_TIMEOUT_MS = 6000;

/**
 * Fetch activity stats from external API for a single user.
 * Includes timeout handling using AbortController.
 *
 * @param {number} userId
 * @returns {Promise<Object>} { activity_count: number } or null on failure
 */
async function fetchExternalStats(userId) {
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);

    try {
        const response = await fetch(`${EXTERNAL_API_BASE}/${userId}`, {
            signal: controller.signal,
        });

        if (!response.ok) {
            throw new Error(`HTTP ${response.status}`);
        }

        return await response.json();
    } catch (error) {
        if (error.name === 'AbortError') {
            console.warn(`[Report] External API timeout for user ${userId}`);
        } else {
            console.warn(`[Report] External API error for user ${userId}: ${error.message}`);
        }
        return null; // Graceful degradation
    } finally {
        clearTimeout(timeoutId);
    }
}

/**
 * Generate the combined analytics report.
 * Fetches local users and external stats in parallel.
 *
 * @returns {Promise<Object>} { report: Array, metadata: Object }
 */
async function generateReport() {
    const startTime = Date.now();

    const users = await usersDb.getAllUsers();
    const externalStatsPromises = users.map((user) => fetchExternalStats(user.id));
    const externalStatsResults = await Promise.all(externalStatsPromises);


    const report = users.map((user, index) => {
        const externalData = externalStatsResults[index];
        return {
            id: user.id,
            name: user.name,
            last_login: user.last_login,
            activity_count: externalData ? externalData.activity_count : null,
            external_data_available: externalData !== null,
        };
    });

    const elapsedMs = Date.now() - startTime;

    return {
        report,
        metadata: {
            total_users: report.length,
            successful_external_calls: report.filter((r) => r.external_data_available).length,
            failed_external_calls: report.filter((r) => !r.external_data_available).length,
            response_time_ms: elapsedMs,
            note: 'External API calls are made in parallel using Promise.all for optimal performance',
        },
    };
}

module.exports = { generateReport };
