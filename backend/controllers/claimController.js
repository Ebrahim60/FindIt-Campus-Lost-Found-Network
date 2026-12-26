import { runQuery, withTransaction } from "../config/db.js";
import { createError } from "../middleware/errorHandler.js";
import { validateClaimInput, parseId, CLAIM_STATUSES } from "../validation/validation.js";

const claimSelect = `
    SELECT cl.ClaimId, cl.ItemId, cl.ClaimantId, cl.Explanation, cl.Status,
           cl.SubmittedAt, cl.ReviewedAt,
           i.Title AS ItemTitle, i.Status AS ItemStatus, i.UserId AS OwnerId,
           cat.Name AS CategoryName, loc.Name AS LocationName,
           claimant.FullName AS ClaimantName, claimant.StudentId AS ClaimantStudentId,
           owner.FullName AS OwnerName, rev.FullName AS ReviewerName
      FROM dbo.Claims cl
      JOIN dbo.Items i         ON i.ItemId = cl.ItemId
      JOIN dbo.Categories cat  ON cat.CategoryId = i.CategoryId
      JOIN dbo.Locations loc   ON loc.LocationId = i.LocationId
      JOIN dbo.Users claimant  ON claimant.UserId = cl.ClaimantId
      JOIN dbo.Users owner     ON owner.UserId = i.UserId
      LEFT JOIN dbo.Users rev  ON rev.UserId = cl.ReviewedBy`;

// Submit a claim on a found item
export const createClaim = async (req, res, next) => {
    try {
        const itemId = parseId(req.params.id);

        if (!itemId) {
            return res.status(400).json({
                message: "Invalid report ID",
            });
        }

        const { errors, values } = validateClaimInput(req.body);

        if (Object.keys(errors).length > 0) {
            return res.status(400).json({
                message: "Please fix the highlighted fields",
                errors,
            });
        }

        // claim + item status update must succeed or fail together
        const claimId = await withTransaction(async (tx) => {
            // lock the item row so two claims can not race each other
            const items = await runQuery(
                `SELECT ItemId, UserId, ReportType, Status
                   FROM dbo.Items WITH (UPDLOCK, HOLDLOCK)
                  WHERE ItemId = @itemId`,
                { itemId },
                tx
            );

            const item = items[0];

            if (!item) {
                throw createError(404, "Report not found");
            }

            if (item.ReportType !== "Found") {
                throw createError(409, "Only found-item reports can be claimed");
            }

            if (item.UserId === req.user.UserId) {
                throw createError(403, "You cannot claim your own found-item report");
            }

            if (!["Open", "Claim Pending"].includes(item.Status)) {
                throw createError(409, `This item is ${item.Status.toLowerCase()} and cannot be claimed`);
            }

            const duplicates = await runQuery(
                "SELECT ClaimId FROM dbo.Claims WHERE ItemId = @itemId AND ClaimantId = @me AND Status <> 'Rejected'",
                { itemId, me: req.user.UserId },
                tx
            );

            if (duplicates.length > 0) {
                throw createError(409, "You already have an active claim for this item");
            }

            const created = await runQuery(
                `INSERT INTO dbo.Claims (ItemId, ClaimantId, Explanation)
                 OUTPUT INSERTED.ClaimId
                 VALUES (@itemId, @me, @explanation)`,
                {
                    itemId,
                    me: req.user.UserId,
                    explanation: values.explanation,
                },
                tx
            );

            await runQuery(
                "UPDATE dbo.Items SET Status = 'Claim Pending', UpdatedAt = SYSUTCDATETIME() WHERE ItemId = @itemId",
                { itemId },
                tx
            );

            return created[0].ClaimId;
        });

        res.status(201).json({
            message: "Claim submitted successfully",
            data: { claimId, status: "Pending" },
        });
    } catch (error) {
        next(error);
    }
};

// Get logged-in user's claims
export const getMyClaims = async (req, res, next) => {
    try {
        const claims = await runQuery(
            `${claimSelect} WHERE cl.ClaimantId = @me ORDER BY cl.SubmittedAt DESC`,
            { me: req.user.UserId }
        );

        res.status(200).json({
            data: claims,
        });
    } catch (error) {
        next(error);
    }
};

// Get claims the user can review (claims on own found reports, admin sees all)
export const getClaimsToReview = async (req, res, next) => {
    try {
        const isAdmin = req.user.Role === "admin";
        const conditions = [];
        const params = {};

        if (!isAdmin) {
            conditions.push("i.UserId = @me");
            params.me = req.user.UserId;
        }

        if (req.query.status) {
            if (!CLAIM_STATUSES.includes(req.query.status)) {
                return res.status(400).json({
                    message: "Invalid claim status",
                });
            }

            conditions.push("cl.Status = @status");
            params.status = req.query.status;
        }

        const whereSql = conditions.length > 0 ? `WHERE ${conditions.join(" AND ")}` : "";

        const claims = await runQuery(
            `${claimSelect} ${whereSql}
              ORDER BY CASE cl.Status WHEN 'Pending' THEN 0 ELSE 1 END, cl.SubmittedAt DESC`,
            params
        );

        res.status(200).json({
            data: claims,
            meta: { scope: isAdmin ? "all" : "owned" },
        });
    } catch (error) {
        next(error);
    }
};

// Approve or reject a claim [Item owner / Admin]
export const reviewClaim = async (req, res, next) => {
    try {
        const claimId = parseId(req.params.id);
        const decision = req.body?.decision;

        if (!claimId) {
            return res.status(400).json({
                message: "Invalid claim ID",
            });
        }

        if (!["Approved", "Rejected"].includes(decision)) {
            return res.status(400).json({
                message: 'Decision must be "Approved" or "Rejected"',
            });
        }

        // claim, other claims and item status change together in ONE transaction
        await withTransaction(async (tx) => {
            const claims = await runQuery(
                `SELECT cl.ClaimId, cl.ItemId, cl.ClaimantId, cl.Status, i.UserId AS OwnerId
                   FROM dbo.Claims cl WITH (UPDLOCK, ROWLOCK)
                   JOIN dbo.Items i ON i.ItemId = cl.ItemId
                  WHERE cl.ClaimId = @claimId`,
                { claimId },
                tx
            );

            const claim = claims[0];

            if (!claim) {
                throw createError(404, "Claim not found");
            }

            const isOwner = claim.OwnerId === req.user.UserId;

            if (!isOwner && req.user.Role !== "admin") {
                throw createError(403, "Only the report owner or an admin can review this claim");
            }

            if (claim.ClaimantId === req.user.UserId) {
                throw createError(403, "You cannot review your own claim");
            }

            if (claim.Status !== "Pending") {
                throw createError(409, `This claim was already ${claim.Status.toLowerCase()}`);
            }

            // lock the item row too
            await runQuery(
                "SELECT ItemId FROM dbo.Items WITH (UPDLOCK, ROWLOCK) WHERE ItemId = @itemId",
                { itemId: claim.ItemId },
                tx
            );

            const params = { claimId, itemId: claim.ItemId, reviewer: req.user.UserId };

            await runQuery(
                `UPDATE dbo.Claims
                    SET Status = @decision, ReviewedAt = SYSUTCDATETIME(), ReviewedBy = @reviewer
                  WHERE ClaimId = @claimId`,
                { ...params, decision },
                tx
            );

            if (decision === "Approved") {
                // reject every other pending claim on this item
                await runQuery(
                    `UPDATE dbo.Claims
                        SET Status = 'Rejected', ReviewedAt = SYSUTCDATETIME(), ReviewedBy = @reviewer
                      WHERE ItemId = @itemId AND Status = 'Pending'`,
                    params,
                    tx
                );

                await runQuery(
                    "UPDATE dbo.Items SET Status = 'Resolved', UpdatedAt = SYSUTCDATETIME() WHERE ItemId = @itemId",
                    params,
                    tx
                );
            } else {
                // back to Open when no pending claims are left
                await runQuery(
                    `UPDATE dbo.Items
                        SET Status = CASE
                                WHEN EXISTS (SELECT 1 FROM dbo.Claims WHERE ItemId = @itemId AND Status = 'Pending')
                                THEN 'Claim Pending'
                                ELSE 'Open'
                            END,
                            UpdatedAt = SYSUTCDATETIME()
                      WHERE ItemId = @itemId`,
                    params,
                    tx
                );
            }
        });

        const updated = await runQuery(`${claimSelect} WHERE cl.ClaimId = @claimId`, { claimId });

        res.status(200).json({
            message: `Claim ${decision.toLowerCase()} successfully`,
            data: updated[0],
        });
    } catch (error) {
        next(error);
    }
};
