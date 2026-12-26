import { runQuery } from "../config/db.js";

// Get categories and locations for the forms and filters
export const getMeta = async (req, res, next) => {
    try {
        const categories = await runQuery("SELECT CategoryId, Name FROM dbo.Categories ORDER BY Name");
        const locations = await runQuery("SELECT LocationId, Name FROM dbo.Locations ORDER BY Name");

        res.status(200).json({
            data: { categories, locations },
        });
    } catch (error) {
        next(error);
    }
};
