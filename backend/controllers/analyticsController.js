import { runQuery } from "../config/db.js";

// Dashboard statistics
export const getDashboard = async (req, res, next) => {
    try {
        const totals = await runQuery(
            `SELECT
                (SELECT COUNT(*) FROM dbo.Items WHERE ReportType = 'Lost' ) AS totalLost,
                (SELECT COUNT(*) FROM dbo.Items WHERE ReportType = 'Found') AS totalFound,
                (SELECT COUNT(*) FROM dbo.Claims WHERE Status = 'Approved') AS itemsReturned,
                (SELECT COUNT(*) FROM dbo.Claims WHERE Status = 'Pending')  AS pendingClaims`,
        );

        const recent = await runQuery(
            `SELECT TOP 6 i.ItemId, i.Title, i.ReportType, i.Status, i.EventDate, i.CreatedAt,
                    c.Name AS CategoryName, l.Name AS LocationName
               FROM dbo.Items i
               JOIN dbo.Categories c ON c.CategoryId = i.CategoryId
               JOIN dbo.Locations  l ON l.LocationId = i.LocationId
              ORDER BY i.CreatedAt DESC, i.ItemId DESC`
        );

        res.status(200).json({
            data: { ...totals[0], recent },
        });
    } catch (error) {
        next(error);
    }
};

// The five SQL reports
export const getReports = async (req, res, next) => {
    try {
        // 1. Lost and found items by category
        const byCategory = await runQuery(
            `SELECT c.Name AS category,
                    SUM(CASE WHEN i.ReportType = 'Lost'  THEN 1 ELSE 0 END) AS lost,
                    SUM(CASE WHEN i.ReportType = 'Found' THEN 1 ELSE 0 END) AS found,
                    COUNT(i.ItemId) AS total
               FROM dbo.Categories c
               LEFT JOIN dbo.Items i ON i.CategoryId = c.CategoryId
              GROUP BY c.Name
              ORDER BY total DESC, c.Name`
        );

        // 2. Reports by status
        const byStatus = await runQuery(
            `SELECT Status AS status, COUNT(*) AS total
               FROM dbo.Items
              GROUP BY Status
              ORDER BY total DESC`
        );

        // 3. Most frequently reported locations
        const topLocations = await runQuery(
            `SELECT TOP 8 l.Name AS location, COUNT(*) AS total
               FROM dbo.Items i
               JOIN dbo.Locations l ON l.LocationId = i.LocationId
              GROUP BY l.Name
              ORDER BY total DESC, l.Name`
        );

        // 4. Claims by status
        const claimsByStatus = await runQuery(
            `SELECT Status AS status, COUNT(*) AS total
               FROM dbo.Claims
              GROUP BY Status
              ORDER BY total DESC`
        );

        // 5. Successfully returned items
        const returned = await runQuery(
            `SELECT i.ItemId, i.Title, c.Name AS category, l.Name AS location, cl.ReviewedAt AS returnedAt
               FROM dbo.Claims cl
               JOIN dbo.Items i ON i.ItemId = cl.ItemId
               JOIN dbo.Categories c ON c.CategoryId = i.CategoryId
               JOIN dbo.Locations l ON l.LocationId = i.LocationId
              WHERE cl.Status = 'Approved'
              ORDER BY cl.ReviewedAt DESC`
        );

        res.status(200).json({
            data: { byCategory, byStatus, topLocations, claimsByStatus, returned },
        });
    } catch (error) {
        next(error);
    }
};
