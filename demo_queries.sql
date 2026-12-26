-- =====================================================
-- FindIt - DBMS Demonstration Queries
-- Run database.sql first
-- =====================================================

USE FindItDB;
GO


-- =====================================================
-- 1. DDL (CREATE TABLE, DROP TABLE)
-- =====================================================

CREATE TABLE dbo.DemoTag(
    TagId INT IDENTITY(1,1) PRIMARY KEY,
    Label NVARCHAR(30) NOT NULL UNIQUE,
    Weight INT NOT NULL DEFAULT 1 CHECK (Weight BETWEEN 1 AND 10)
);

INSERT INTO dbo.DemoTag(Label)
VALUES ('fragile');

SELECT * FROM dbo.DemoTag;

DROP TABLE dbo.DemoTag;
GO


-- =====================================================
-- 2. INSERT
-- =====================================================

BEGIN TRAN;

INSERT INTO dbo.Items
(UserId, CategoryId, LocationId, Title, Description, ReportType, EventDate)
VALUES
(1, 4, 1, 'Demo keys', 'Two keys on a green ring, demo row.', 'Lost', CAST(SYSUTCDATETIME() AS DATE));

SELECT TOP 1 * FROM dbo.Items
ORDER BY ItemId DESC;

ROLLBACK TRAN; -- COMMIT dile data save hobe
GO


-- =====================================================
-- 3. SELECT with WHERE and ORDER BY
-- =====================================================

SELECT ItemId, Title, ReportType, Status, EventDate
FROM dbo.Items
WHERE Status IN ('Open','Claim Pending')
AND ReportType = 'Found'
ORDER BY EventDate DESC;


-- =====================================================
-- 4. JOIN
-- =====================================================

-- Items, Categories, Locations and Users

SELECT
    Items.ItemId,
    Items.Title,
    Items.ReportType,
    Categories.Name AS Category,
    Locations.Name AS Location,
    Users.FullName AS Reporter
FROM dbo.Items Items
INNER JOIN dbo.Categories Categories
ON Items.CategoryId = Categories.CategoryId
INNER JOIN dbo.Locations Locations
ON Items.LocationId = Locations.LocationId
INNER JOIN dbo.Users Users
ON Items.UserId = Users.UserId
ORDER BY Items.CreatedAt DESC;


-- Claims with claimant, owner and reviewer

SELECT
    Claims.ClaimId,
    Items.Title,
    Claimant.FullName AS Claimant,
    Owner.FullName AS ItemOwner,
    Claims.Status,
    Reviewer.FullName AS ReviewedBy
FROM dbo.Claims Claims
INNER JOIN dbo.Items Items
ON Claims.ItemId = Items.ItemId
INNER JOIN dbo.Users Claimant
ON Claims.ClaimantId = Claimant.UserId
INNER JOIN dbo.Users Owner
ON Items.UserId = Owner.UserId
LEFT JOIN dbo.Users Reviewer
ON Claims.ReviewedBy = Reviewer.UserId;


-- =====================================================
-- 5. GROUP BY and Aggregate Functions
-- =====================================================

-- Items per category: Lost, Found and Total

SELECT
    Categories.Name AS Category,
    SUM(CASE WHEN Items.ReportType = 'Lost' THEN 1 ELSE 0 END) AS LostCount,
    SUM(CASE WHEN Items.ReportType = 'Found' THEN 1 ELSE 0 END) AS FoundCount,
    COUNT(Items.ItemId) AS Total
FROM dbo.Categories Categories
LEFT JOIN dbo.Items Items
ON Categories.CategoryId = Items.CategoryId
GROUP BY Categories.Name
ORDER BY Total DESC;


-- Items by Status

SELECT Status, COUNT(*) AS Total
FROM dbo.Items
GROUP BY Status;


-- Most frequently reported locations

SELECT TOP 5
    Locations.Name,
    COUNT(*) AS Reports
FROM dbo.Items Items
INNER JOIN dbo.Locations Locations
ON Items.LocationId = Locations.LocationId
GROUP BY Locations.Name
HAVING COUNT(*) >= 1
ORDER BY Reports DESC;


-- Claims by Status

SELECT Status, COUNT(*) AS Total
FROM dbo.Claims
GROUP BY Status;


-- Successfully returned items

SELECT
    Items.Title,
    Categories.Name AS Category,
    Claims.ReviewedAt AS ReturnedOn
FROM dbo.Claims Claims
INNER JOIN dbo.Items Items
ON Claims.ItemId = Items.ItemId
INNER JOIN dbo.Categories Categories
ON Items.CategoryId = Categories.CategoryId
WHERE Claims.Status = 'Approved';


-- =====================================================
-- 6. SUBQUERIES
-- =====================================================

-- (a) Users who have never reported anything

SELECT FullName, Email
FROM dbo.Users
WHERE UserId NOT IN (
    SELECT UserId FROM dbo.Items
);


-- (b) Found items that have at least one pending claim

SELECT Title
FROM dbo.Items
WHERE ReportType = 'Found'
AND ItemId IN (
    SELECT ItemId
    FROM dbo.Claims
    WHERE Status = 'Pending'
);


-- (c) Categories with more reports than the average category

SELECT Categories.Name
FROM dbo.Categories Categories
WHERE
(
    SELECT COUNT(*)
    FROM dbo.Items
    WHERE CategoryId = Categories.CategoryId
)
>
(
    SELECT AVG(CategoryTotal * 1.0)
    FROM
    (
        SELECT COUNT(*) AS CategoryTotal
        FROM dbo.Items
        GROUP BY CategoryId
    ) AS CategoryData
);


-- =====================================================
-- 7. Rule-based Item Matching
-- Lost item 1 vs Found items
-- =====================================================

SELECT
    Found.ItemId,
    Found.Title,

    (CASE
        WHEN Found.CategoryId = Lost.CategoryId THEN 40
        ELSE 0
    END)
    +
    (CASE
        WHEN Found.LocationId = Lost.LocationId THEN 25
        ELSE 0
    END) AS PartialScore,

    ABS(DATEDIFF(DAY, Lost.EventDate, Found.EventDate)) AS DaysApart

FROM dbo.Items Lost
INNER JOIN dbo.Items Found
ON Found.ReportType = 'Found'
AND Found.Status IN ('Open','Claim Pending')

WHERE Lost.ItemId = 1
AND
(
    Found.CategoryId = Lost.CategoryId
    OR Found.LocationId = Lost.LocationId
)

ORDER BY PartialScore DESC;


-- =====================================================
-- 8. UPDATE
-- =====================================================

BEGIN TRAN;

UPDATE dbo.Items
SET Status = 'Resolved',
    UpdatedAt = SYSUTCDATETIME()
WHERE ItemId = 9;

SELECT ItemId, Status
FROM dbo.Items
WHERE ItemId = 9;

ROLLBACK TRAN;
GO


-- =====================================================
-- 9. DELETE
-- =====================================================

BEGIN TRAN;

DELETE FROM dbo.Items
WHERE ItemId = 4; -- No claims, so delete will succeed

SELECT COUNT(*) AS StillThere
FROM dbo.Items
WHERE ItemId = 4;

ROLLBACK TRAN;
GO


-- =====================================================
-- 10. Constraint and Integrity Violations
-- These queries are expected to fail
-- =====================================================

-- Foreign Key violation

BEGIN TRY

    INSERT INTO dbo.Items
    (UserId, CategoryId, LocationId, Title, Description, ReportType, EventDate)
    VALUES
    (1, 999, 1, 'Bad FK', 'Category does not exist.', 'Lost', SYSUTCDATETIME());

END TRY
BEGIN CATCH

    PRINT 'FK blocked: ' + ERROR_MESSAGE();

END CATCH;


-- CHECK violation

BEGIN TRY

    UPDATE dbo.Items
    SET Status = 'Lost Forever'
    WHERE ItemId = 1;

END TRY
BEGIN CATCH

    PRINT 'CHECK blocked: ' + ERROR_MESSAGE();

END CATCH;


-- UNIQUE violation

BEGIN TRY

    INSERT INTO dbo.Users
    (FullName, Email, StudentId, PasswordHash)
    VALUES
    ('Dup', 'ayesha@campus.edu', 'X-1', 'hash');

END TRY
BEGIN CATCH

    PRINT 'UNIQUE blocked: ' + ERROR_MESSAGE();

END CATCH;


-- Filtered Unique Index violation

BEGIN TRY

    INSERT INTO dbo.Claims
    (ItemId, ClaimantId, Explanation)
    VALUES
    (7, 3, 'Second active claim');

END TRY
BEGIN CATCH

    PRINT 'Duplicate claim blocked: ' + ERROR_MESSAGE();

END CATCH;


-- Delete blocked by Foreign Key

BEGIN TRY

    DELETE FROM dbo.Items
    WHERE ItemId = 2;

END TRY
BEGIN CATCH

    PRINT 'FK delete blocked: ' + ERROR_MESSAGE();

END CATCH;
GO


-- =====================================================
-- 11. TRANSACTION
-- Approve a claim atomically
-- =====================================================

BEGIN TRY

    BEGIN TRAN;

    DECLARE @ClaimId INT;
    DECLARE @ReviewerId INT;
    DECLARE @ItemId INT;

    SET @ClaimId = 2;
    SET @ReviewerId = 2;

    SELECT @ItemId = ItemId
    FROM dbo.Claims
    WHERE ClaimId = @ClaimId;


    UPDATE dbo.Claims
    SET Status = 'Approved',
        ReviewedAt = SYSUTCDATETIME(),
        ReviewedBy = @ReviewerId
    WHERE ClaimId = @ClaimId
    AND Status = 'Pending';


    IF @@ROWCOUNT = 0
    BEGIN
        RAISERROR('Claim is not pending.', 16, 1);
    END


    UPDATE dbo.Claims
    SET Status = 'Rejected',
        ReviewedAt = SYSUTCDATETIME(),
        ReviewedBy = @ReviewerId
    WHERE ItemId = @ItemId
    AND Status = 'Pending';


    UPDATE dbo.Items
    SET Status = 'Resolved',
        UpdatedAt = SYSUTCDATETIME()
    WHERE ItemId = @ItemId;


    SELECT
        Items.ItemId,
        Items.Status AS ItemStatus,
        Claims.Status AS ClaimStatus
    FROM dbo.Items Items
    INNER JOIN dbo.Claims Claims
    ON Items.ItemId = Claims.ItemId
    WHERE Items.ItemId = @ItemId;


    ROLLBACK TRAN; -- Demo only, COMMIT dile save hobe

END TRY

BEGIN CATCH

    IF @@TRANCOUNT > 0
    BEGIN
        ROLLBACK TRAN;
    END

    PRINT 'Transaction rolled back: ' + ERROR_MESSAGE();

END CATCH;
GO


-- =====================================================
-- 12. Dashboard Statistics
-- =====================================================

SELECT
    (SELECT COUNT(*) FROM dbo.Items WHERE ReportType = 'Lost') AS TotalLost,

    (SELECT COUNT(*) FROM dbo.Items WHERE ReportType = 'Found') AS TotalFound,

    (SELECT COUNT(*) FROM dbo.Claims WHERE Status = 'Approved') AS ItemsReturned,

    (SELECT COUNT(*) FROM dbo.Claims WHERE Status = 'Pending') AS PendingClaims;
GO
