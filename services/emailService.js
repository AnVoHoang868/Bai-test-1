const FAILURE_RATE = 0.1;

/**
 * Send an email notification (simulated)
 * @param {Object} options
 * @param {string} options.to - Recipient email
 * @param {string} options.subject - Email subject
 * @param {string} options.body - Email body
 * @returns {Promise<{ success: boolean, messageId?: string, error?: string }>}
 */
async function sendEmail({ to, subject, body }) {
    const latency = Math.floor(Math.random() * 150) + 50;
    await new Promise((resolve) => setTimeout(resolve, latency));

    if (Math.random() < FAILURE_RATE) {
        const error = `SMTP connection failed for ${to}`;
        console.log(`[Email] ❌ FAILED: To=${to} | Subject="${subject}" | Error: ${error}`);
        throw new Error(error);
    }

    const messageId = `msg_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
    console.log(`[Email] ✅ SENT: To=${to} | Subject="${subject}" | MessageID=${messageId}`);

    return { success: true, messageId };
}

module.exports = { sendEmail };
