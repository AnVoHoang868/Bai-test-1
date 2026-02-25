const emailService = require('./emailService');
const logService = require('./logService');

const CONFIG = {
    MAX_CONCURRENCY: 50,
    MAX_RETRIES: 3,
    BASE_RETRY_DELAY_MS: 1000,
};

const queue = {
    pending: [],
    processing: 0,
    completed: 0,
    failed: 0,
    totalEnqueued: 0,
};

/**
 * Enqueue notifications for processing
 * @param {Array<Object>} notifications - Array of { orderId, email, status }
 * @returns {Object} Queue status after enqueueing
 */
function enqueue(notifications) {
    const jobs = notifications.map((notification) => ({
        id: `job_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`,
        orderId: notification.orderId,
        email: notification.email,
        orderStatus: notification.status,
        attempt: 0,
        maxRetries: CONFIG.MAX_RETRIES,
        createdAt: new Date().toISOString(),
    }));

    queue.pending.push(...jobs);
    queue.totalEnqueued += jobs.length;

    console.log(`[NotificationService] Enqueued ${jobs.length} jobs. Total pending: ${queue.pending.length}`);

    processQueue();

    return getStatus();
}

function processQueue() {
    while (queue.processing < CONFIG.MAX_CONCURRENCY && queue.pending.length > 0) {
        const job = queue.pending.shift();
        queue.processing++;
        processJob(job);
    }
}

/**
 * Process a single notification job
 * @param {Object} job - The job to process
 */
async function processJob(job) {
    job.attempt++;

    try {

        const result = await emailService.sendEmail({
            to: job.email,
            subject: `Order #${job.orderId} Status Update`,
            body: `Your order #${job.orderId} status has been updated to: ${job.orderStatus}`,
        });


        logService.log({
            status: 'success',
            jobId: job.id,
            orderId: job.orderId,
            email: job.email,
            messageId: result.messageId,
            attempt: job.attempt,
        });

        queue.completed++;
        console.log(`[NotificationService] ✅ Job ${job.id} completed (attempt ${job.attempt})`);
    } catch (error) {

        if (job.attempt < job.maxRetries) {

            const retryDelay = CONFIG.BASE_RETRY_DELAY_MS * Math.pow(2, job.attempt - 1);

            console.log(
                `[NotificationService] ⚠️ Job ${job.id} failed (attempt ${job.attempt}/${job.maxRetries}). ` +
                `Retrying in ${retryDelay}ms...`
            );


            logService.log({
                status: 'retry',
                jobId: job.id,
                orderId: job.orderId,
                email: job.email,
                error: error.message,
                attempt: job.attempt,
                nextRetryMs: retryDelay,
            });


            setTimeout(() => {
                queue.pending.unshift(job);
                processQueue();
            }, retryDelay);
        } else {

            console.log(
                `[NotificationService] ❌ Job ${job.id} permanently failed after ${job.attempt} attempts`
            );

            logService.log({
                status: 'failure',
                jobId: job.id,
                orderId: job.orderId,
                email: job.email,
                error: error.message,
                attempt: job.attempt,
                permanent: true,
            });

            queue.failed++;
        }
    } finally {
        queue.processing--;

        processQueue();
    }
}

/**
 * Get current queue status
 * @returns {Object} Queue statistics
 */
function getStatus() {
    return {
        pending: queue.pending.length,
        processing: queue.processing,
        completed: queue.completed,
        failed: queue.failed,
        totalEnqueued: queue.totalEnqueued,
        config: {
            maxConcurrency: CONFIG.MAX_CONCURRENCY,
            maxRetries: CONFIG.MAX_RETRIES,
            baseRetryDelayMs: CONFIG.BASE_RETRY_DELAY_MS,
        },
    };
}

module.exports = { enqueue, getStatus };
