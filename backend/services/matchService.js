import { runQuery } from "../config/db.js";

// Rule-based score out of 100 (not AI):
// same category 45, same location 30, date closeness up to 25
export const scoreMatch = (base, candidate, dateRange) => {
    const reasons = [];
    let score = 0;

    if (base.CategoryId === candidate.CategoryId) {
        score += 45;
        reasons.push("Same category");
    }

    if (base.LocationId === candidate.LocationId) {
        score += 30;
        reasons.push("Same location");
    }

    const daysApart = Math.abs(candidate.DayGap);

    if (daysApart <= dateRange) {
        score += Math.round(25 * (1 - daysApart / (dateRange + 1)));
        reasons.push(daysApart === 0 ? "Same day" : `${daysApart} day${daysApart === 1 ? "" : "s"} apart`);
    }

    return { score, reasons };
};

// Find likely matches for one report
export const findMatches = async (itemId, limit = 5) => {
    // read at call time so .env is already loaded
    const dateRange = Number(process.env.MATCH_DATE_RANGE_DAYS) || 14;

    const bases = await runQuery(
        `SELECT ItemId, ReportType, CategoryId, LocationId, EventDate
           FROM dbo.Items
          WHERE ItemId = @id`,
        { id: itemId }
    );

    const base = bases[0];

    if (!base) return [];

    const candidates = await runQuery(
        `SELECT i.ItemId, i.Title, i.Description, i.ReportType, i.CategoryId, i.LocationId,
                i.EventDate, i.Status,
                c.Name AS CategoryName, l.Name AS LocationName,
                DATEDIFF(DAY, @eventDate, i.EventDate) AS DayGap
           FROM dbo.Items i
           JOIN dbo.Categories c ON c.CategoryId = i.CategoryId
           JOIN dbo.Locations  l ON l.LocationId = i.LocationId
          WHERE i.ReportType <> @type
            AND i.Status IN ('Open', 'Claim Pending')
            AND (i.CategoryId = @cat OR i.LocationId = @loc)
            AND ABS(DATEDIFF(DAY, @eventDate, i.EventDate)) <= @range * 3`,
        {
            type: base.ReportType,
            cat: base.CategoryId,
            loc: base.LocationId,
            eventDate: base.EventDate,
            range: dateRange,
        }
    );

    return candidates
        .map((candidate) => ({ ...candidate, ...scoreMatch(base, candidate, dateRange) }))
        .filter((candidate) => candidate.score >= 40)
        .sort((a, b) => b.score - a.score)
        .slice(0, limit)
        .map(({ DayGap, ...rest }) => rest);
};
