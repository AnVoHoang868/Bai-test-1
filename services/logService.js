const fs = require('fs');
const path = require('path');

const LOG_DIR = path.join(__dirname, '..', 'logs');
const LOG_FILE = path.join(LOG_DIR, 'notifications.log');

if (!fs.existsSync(LOG_DIR)) {
    fs.mkdirSync(LOG_DIR, { recursive: true });
}

let writeBuffer = [];
let flushTimer = null;
const FLUSH_INTERVAL_MS = 500;

function flushBuffer() {
    if (writeBuffer.length === 0) return;

    const entries = writeBuffer.join('');
    writeBuffer = [];

    fs.appendFile(LOG_FILE, entries, (err) => {
        if (err) {
            console.error(`[LogService] Failed to write log: ${err.message}`);
        }
    });
}

function scheduleFlush() {
    if (!flushTimer) {
        flushTimer = setTimeout(() => {
            flushTimer = null;
            flushBuffer();
        }, FLUSH_INTERVAL_MS);
    }
}

/**
 * Log a notification result asynchronously
 * @param {Object} entry
 * @param {string} entry.status - 'success' or 'failure'
 * @param {string} entry.orderId - Order ID
 * @param {string} entry.email - Recipient email
 * @param {string} [entry.messageId] - Email message ID 
 * @param {string} [entry.error] - Error message (on failure)
 * @param {number} [entry.attempt] - Retry attempt number
 */
function log(entry) {
    const logLine = JSON.stringify({
        timestamp: new Date().toISOString(),
        ...entry,
    }) + '\n';

    writeBuffer.push(logLine);
    scheduleFlush();
}

/**
 * Force flush all pending logs (for graceful shutdown)
 */
function forceFlush() {
    if (flushTimer) {
        clearTimeout(flushTimer);
        flushTimer = null;
    }
    flushBuffer();
}

/**
 * Get all log entries (for status endpoint)
 * @returns {Promise<Array>}
 */
async function getLogEntries() {
    return new Promise((resolve, reject) => {
        fs.readFile(LOG_FILE, 'utf8', (err, data) => {
            if (err) {
                if (err.code === 'ENOENT') return resolve([]);
                return reject(err);
            }
            const entries = data
                .trim()
                .split('\n')
                .filter(Boolean)
                .map((line) => JSON.parse(line));
            resolve(entries);
        });
    });
}

module.exports = { log, forceFlush, getLogEntries };
