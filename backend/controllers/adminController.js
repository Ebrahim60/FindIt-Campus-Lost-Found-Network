import { runQuery } from "../config/db.js";
import { escapeLike } from "../validation/validation.js";

// Admin summary statistics [Admin]
export const getAdminStats = async (req, res, next) => {
    try {
        const stats = await runQuery(
            `SELECT
                (SELECT COUNT(*) FROM dbo.Users) AS users,
                (SELECT COUNT(*) FROM dbo.Items) AS reports,
                (SELECT COUNT(*) FROM dbo.Claims WHERE Status = 'Pending') AS pendingClaims,
                (SELECT COUNT(*) FROM dbo.Claims WHERE Status = 'Approved') AS returnedItems`
        );

        res.status(200).json({
            data: stats[0],
        });
    } catch (error) {
        next(error);
    }
};

// Get all users [Admin]
export const getUsers = async (req, res, next) => {
    try {
        const params = {};
        let whereSql = "";

        if (req.query.search) {
            whereSql = "WHERE u.FullName LIKE @search OR u.Email LIKE @search OR u.StudentId LIKE @search";
            params.search = `%${escapeLike(req.query.search)}%`;
        }

        const users = await runQuery(
            `SELECT u.UserId, u.FullName, u.Email, u.StudentId, u.Role, u.CreatedAt,
                    (SELECT COUNT(*) FROM dbo.Items  WHERE UserId = u.UserId)     AS reportCount,
                    (SELECT COUNT(*) FROM dbo.Claims WHERE ClaimantId = u.UserId) AS claimCount
               FROM dbo.Users u
               ${whereSql}
              ORDER BY u.CreatedAt DESC, u.UserId DESC`,
            params
        );

        res.status(200).json({
            data: users,
        });
    } catch (error) {
        next(error);
    }
};
