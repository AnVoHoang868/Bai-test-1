const reportService = require('../services/reportService');

async function getReport(req, res, next) {
    try {
        console.log('[Report] Generating analytics report...');
        const result = await reportService.generateReport();

        return res.status(200).json({
            success: true,
            message: 'Analytics report generated successfully',
            ...result,
        });
    } catch (error) {
        next(error);
    }
}

module.exports = { getReport };
