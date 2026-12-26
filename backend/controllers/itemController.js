import { runQuery } from "../config/db.js";
import {
    validateItemInput,
    parseId,
    escapeLike,
    REPORT_TYPES,
} from "../validation/validation.js";
import { findMatches } from "../services/matchService.js";

const baseSelect = `
    SELECT i.ItemId, i.Title, i.Description, i.ReportType, i.EventDate, i.Status,
           i.CreatedAt, i.UpdatedAt, i.UserId, i.CategoryId, i.LocationId,
           c.Name AS CategoryName, l.Name AS LocationName, u.FullName AS ReporterName
      FROM dbo.Items i
      JOIN dbo.Categories c ON c.CategoryId = i.CategoryId
      JOIN dbo.Locations  l ON l.LocationId = i.LocationId
      JOIN dbo.Users      u ON u.UserId     = i.UserId`;

const foreignKeyMessage = "The selected category or location does not exist";

// Find one report with its category, location and reporter
const findItemById = async (itemId) => {
    const items = await runQuery(`${baseSelect} WHERE i.ItemId = @itemId`, { itemId });
    return items[0];
};

// Get all reports (filter by type, category, location and search)
export const getItems = async (req, res, next) => {
    try {
        const filters = req.query;
        const isAdmin = req.user.Role === "admin";
        const onlyMine = filters.mine === "1";
        const adminScope = filters.scope === "admin";

        if (adminScope && !isAdmin) {
            return res.status(403).json({
                message: "Admin access required",
            });
        }

        const conditions = [];
        const params = {};

        if (onlyMine) {
            conditions.push("i.UserId = @me");
            params.me = req.user.UserId;
        } else if (!adminScope) {
            // the browse list only shows active reports
            conditions.push("i.Status IN ('Open', 'Claim Pending')");
        }

        if (filters.type) {
            if (!REPORT_TYPES.includes(filters.type)) {
                return res.status(400).json({
                    message: "Invalid report type",
                });
            }

            conditions.push("i.ReportType = @type");
            params.type = filters.type;
        }

        if (filters.categoryId) {
            const categoryId = parseId(filters.categoryId);

            if (!categoryId) {
                return res.status(400).json({
                    message: "Invalid category ID",
                });
            }

            conditions.push("i.CategoryId = @categoryId");
            params.categoryId = categoryId;
        }

        if (filters.locationId) {
            const locationId = parseId(filters.locationId);

            if (!locationId) {
                return res.status(400).json({
                    message: "Invalid location ID",
                });
            }

            conditions.push("i.LocationId = @locationId");
            params.locationId = locationId;
        }

        if (filters.search && String(filters.search).trim()) {
            conditions.push("(i.Title LIKE @search OR i.Description LIKE @search)");
            params.search = `%${escapeLike(filters.search)}%`;
        }

        const whereSql = conditions.length > 0 ? `WHERE ${conditions.join(" AND ")}` : "";

        const items = await runQuery(
            `${baseSelect} ${whereSql} ORDER BY i.CreatedAt DESC, i.ItemId DESC`,
            params
        );

        res.status(200).json({
            data: items,
        });
    } catch (error) {
        next(error);
    }
};

// Get single report
export const getItemById = async (req, res, next) => {
    try {
        const itemId = parseId(req.params.id);

        if (!itemId) {
            return res.status(400).json({
                message: "Invalid report ID",
            });
        }

        const item = await findItemById(itemId);

        if (!item) {
            return res.status(404).json({
                message: "Report not found",
            });
        }

        const isOwner = item.UserId === req.user.UserId;
        const isAdmin = req.user.Role === "admin";

        const myClaims = await runQuery(
            `SELECT TOP 1 ClaimId, Status, SubmittedAt
               FROM dbo.Claims
              WHERE ItemId = @itemId AND ClaimantId = @me
              ORDER BY SubmittedAt DESC`,
            { itemId, me: req.user.UserId }
        );

        const pendingResult = await runQuery(
            "SELECT COUNT(*) AS pending FROM dbo.Claims WHERE ItemId = @itemId AND Status = 'Pending'",
            { itemId }
        );

        const claimResult = await runQuery(
            "SELECT COUNT(*) AS claimCount FROM dbo.Claims WHERE ItemId = @itemId",
            { itemId }
        );

        const myClaim = myClaims[0] || null;
        const hasActiveClaim = myClaim && myClaim.Status !== "Rejected";

        const canClaim =
            item.ReportType === "Found" &&
            !isOwner &&
            ["Open", "Claim Pending"].includes(item.Status) &&
            !hasActiveClaim;

        res.status(200).json({
            data: {
                ...item,
                isOwner,
                canEdit: isOwner && item.Status === "Open",
                canDelete: (isOwner || isAdmin) && claimResult[0].claimCount === 0,
                canClaim,
                myClaim,
                pendingClaims: isOwner || isAdmin ? pendingResult[0].pending : undefined,
            },
        });
    } catch (error) {
        next(error);
    }
};

// Get possible matches for a report
export const getItemMatches = async (req, res, next) => {
    try {
        const itemId = parseId(req.params.id);

        if (!itemId) {
            return res.status(400).json({
                message: "Invalid report ID",
            });
        }

        const item = await findItemById(itemId);

        if (!item) {
            return res.status(404).json({
                message: "Report not found",
            });
        }

        const matches = await findMatches(itemId);

        res.status(200).json({
            data: matches,
        });
    } catch (error) {
        next(error);
    }
};

// Create report
export const createItem = async (req, res, next) => {
    try {
        const { errors, values } = validateItemInput(req.body);

        if (Object.keys(errors).length > 0) {
            return res.status(400).json({
                message: "Please fix the highlighted fields",
                errors,
            });
        }

        let created;

        try {
            created = await runQuery(
                `INSERT INTO dbo.Items (UserId, CategoryId, LocationId, Title, Description, ReportType, EventDate)
                 OUTPUT INSERTED.ItemId
                 VALUES (@userId, @categoryId, @locationId, @title, @description, @reportType, @eventDate)`,
                {
                    userId: req.user.UserId,
                    categoryId: values.categoryId,
                    locationId: values.locationId,
                    title: values.title,
                    description: values.description,
                    reportType: values.reportType,
                    eventDate: values.eventDate,
                }
            );
        } catch (error) {
            // 547 = foreign key violation
            if (error.number === 547) {
                return res.status(400).json({
                    message: foreignKeyMessage,
                });
            }

            throw error;
        }

        const item = await findItemById(created[0].ItemId);

        res.status(201).json({
            message: "Report created successfully",
            data: item,
        });
    } catch (error) {
        next(error);
    }
};

// Update own report
export const updateItem = async (req, res, next) => {
    try {
        const itemId = parseId(req.params.id);

        if (!itemId) {
            return res.status(400).json({
                message: "Invalid report ID",
            });
        }

        const item = await findItemById(itemId);

        if (!item) {
            return res.status(404).json({
                message: "Report not found",
            });
        }

        if (item.UserId !== req.user.UserId) {
            return res.status(403).json({
                message: "You can only edit your own reports",
            });
        }

        if (item.Status !== "Open") {
            return res.status(409).json({
                message: `A report with status "${item.Status}" can no longer be edited`,
            });
        }

        // report type can not be changed after creation
        const { errors, values } = validateItemInput({ ...req.body, reportType: item.ReportType });

        if (Object.keys(errors).length > 0) {
            return res.status(400).json({
                message: "Please fix the highlighted fields",
                errors,
            });
        }

        try {
            await runQuery(
                `UPDATE dbo.Items
                    SET Title = @title, Description = @description, CategoryId = @categoryId,
                        LocationId = @locationId, EventDate = @eventDate,
                        UpdatedAt = SYSUTCDATETIME()
                  WHERE ItemId = @itemId AND UserId = @userId`,
                {
                    itemId,
                    userId: req.user.UserId,
                    title: values.title,
                    description: values.description,
                    categoryId: values.categoryId,
                    locationId: values.locationId,
                    eventDate: values.eventDate,
                }
            );
        } catch (error) {
            if (error.number === 547) {
                return res.status(400).json({
                    message: foreignKeyMessage,
                });
            }

            throw error;
        }

        const updatedItem = await findItemById(itemId);

        res.status(200).json({
            message: "Report updated successfully",
            data: updatedItem,
        });
    } catch (error) {
        next(error);
    }
};

// Delete report [Owner / Admin]
export const deleteItem = async (req, res, next) => {
    try {
        const itemId = parseId(req.params.id);

        if (!itemId) {
            return res.status(400).json({
                message: "Invalid report ID",
            });
        }

        const item = await findItemById(itemId);

        if (!item) {
            return res.status(404).json({
                message: "Report not found",
            });
        }

        const isOwner = item.UserId === req.user.UserId;

        if (!isOwner && req.user.Role !== "admin") {
            return res.status(403).json({
                message: "You can only delete your own reports",
            });
        }

        const claimResult = await runQuery(
            "SELECT COUNT(*) AS total FROM dbo.Claims WHERE ItemId = @itemId",
            { itemId }
        );

        if (claimResult[0].total > 0) {
            return res.status(409).json({
                message: "This report has claims and cannot be deleted",
            });
        }

        await runQuery("DELETE FROM dbo.Items WHERE ItemId = @itemId", { itemId });

        res.status(200).json({
            message: "Report deleted successfully",
            data: { deleted: itemId },
        });
    } catch (error) {
        next(error);
    }
};
