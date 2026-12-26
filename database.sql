-- =====================================================
-- FindIt - Campus Lost & Found System
-- SQL Server Database Setup
-- =====================================================

USE master;
GO

IF DB_ID('FindItDB') IS NOT NULL
BEGIN
    ALTER DATABASE FindItDB SET SINGLE_USER WITH ROLLBACK IMMEDIATE;
    DROP DATABASE FindItDB;
END
GO

CREATE DATABASE FindItDB;
GO

USE FindItDB;
GO


-- =====================================================
-- 1. Users Table
-- =====================================================

CREATE TABLE dbo.Users(
    UserId INT IDENTITY(1,1) CONSTRAINT PK_Users PRIMARY KEY,
    FullName NVARCHAR(100) NOT NULL,
    Email NVARCHAR(150) NOT NULL CONSTRAINT UQ_Users_Email UNIQUE,
    StudentId NVARCHAR(30) NOT NULL CONSTRAINT UQ_Users_StudentId UNIQUE,
    PasswordHash NVARCHAR(100) NOT NULL, -- bcrypt hash only
    Role NVARCHAR(10) NOT NULL CONSTRAINT DF_Users_Role DEFAULT 'user'
         CONSTRAINT CK_Users_Role CHECK (Role IN ('user','admin')),
    CreatedAt DATETIME2(0) NOT NULL CONSTRAINT DF_Users_CreatedAt DEFAULT SYSUTCDATETIME()
);


-- =====================================================
-- 2. Categories Table
-- =====================================================

CREATE TABLE dbo.Categories(
    CategoryId INT IDENTITY(1,1) CONSTRAINT PK_Categories PRIMARY KEY,
    Name NVARCHAR(60) NOT NULL CONSTRAINT UQ_Categories_Name UNIQUE
);


-- =====================================================
-- 3. Locations Table
-- =====================================================

CREATE TABLE dbo.Locations(
    LocationId INT IDENTITY(1,1) CONSTRAINT PK_Locations PRIMARY KEY,
    Name NVARCHAR(100) NOT NULL CONSTRAINT UQ_Locations_Name UNIQUE
);


-- =====================================================
-- 4. Items Table
-- =====================================================

CREATE TABLE dbo.Items(
    ItemId INT IDENTITY(1,1) CONSTRAINT PK_Items PRIMARY KEY,
    UserId INT NOT NULL CONSTRAINT FK_Items_Users
        FOREIGN KEY REFERENCES dbo.Users(UserId),

    CategoryId INT NOT NULL CONSTRAINT FK_Items_Categories
        FOREIGN KEY REFERENCES dbo.Categories(CategoryId),

    LocationId INT NOT NULL CONSTRAINT FK_Items_Locations
        FOREIGN KEY REFERENCES dbo.Locations(LocationId),

    Title NVARCHAR(120) NOT NULL,
    Description NVARCHAR(1000) NOT NULL,

    ReportType NVARCHAR(5) NOT NULL CONSTRAINT CK_Items_Type
        CHECK (ReportType IN ('Lost','Found')),

    EventDate DATE NOT NULL, -- date lost / found

    Status NVARCHAR(15) NOT NULL CONSTRAINT DF_Items_Status DEFAULT 'Open'
        CONSTRAINT CK_Items_Status
        CHECK (Status IN ('Open','Claim Pending','Resolved')),

    CreatedAt DATETIME2(0) NOT NULL CONSTRAINT DF_Items_CreatedAt DEFAULT SYSUTCDATETIME(),
    UpdatedAt DATETIME2(0) NOT NULL CONSTRAINT DF_Items_UpdatedAt DEFAULT SYSUTCDATETIME(),

    CONSTRAINT CK_Items_EventDate CHECK (EventDate <= CAST('2100-01-01' AS DATE))
);


-- =====================================================
-- 5. Claims Table
-- =====================================================

CREATE TABLE dbo.Claims(
    ClaimId INT IDENTITY(1,1) CONSTRAINT PK_Claims PRIMARY KEY,

    ItemId INT NOT NULL CONSTRAINT FK_Claims_Items
        FOREIGN KEY REFERENCES dbo.Items(ItemId),

    ClaimantId INT NOT NULL CONSTRAINT FK_Claims_Claimant
        FOREIGN KEY REFERENCES dbo.Users(UserId),

    Explanation NVARCHAR(1000) NOT NULL,

    Status NVARCHAR(10) NOT NULL CONSTRAINT DF_Claims_Status DEFAULT 'Pending'
        CONSTRAINT CK_Claims_Status
        CHECK (Status IN ('Pending','Approved','Rejected')),

    SubmittedAt DATETIME2(0) NOT NULL CONSTRAINT DF_Claims_Submitted DEFAULT SYSUTCDATETIME(),

    ReviewedAt DATETIME2(0) NULL,

    ReviewedBy INT NULL CONSTRAINT FK_Claims_Reviewer
        FOREIGN KEY REFERENCES dbo.Users(UserId),

    CONSTRAINT CK_Claims_ReviewPair CHECK (
        (Status = 'Pending' AND ReviewedAt IS NULL AND ReviewedBy IS NULL)
        OR
        (Status <> 'Pending' AND ReviewedAt IS NOT NULL AND ReviewedBy IS NOT NULL)
    )
);
GO


-- =====================================================
-- Indexes
-- =====================================================

CREATE INDEX IX_Items_Type_Status
ON dbo.Items(ReportType, Status)
INCLUDE (CategoryId, LocationId, EventDate);

CREATE INDEX IX_Items_Category
ON dbo.Items(CategoryId);

CREATE INDEX IX_Items_Location
ON dbo.Items(LocationId);

CREATE INDEX IX_Items_User
ON dbo.Items(UserId);

CREATE INDEX IX_Items_EventDate
ON dbo.Items(EventDate DESC);

CREATE INDEX IX_Claims_Item
ON dbo.Claims(ItemId, Status);

CREATE INDEX IX_Claims_Claimant
ON dbo.Claims(ClaimantId);

-- A user can have only one Pending or Approved claim per item

CREATE UNIQUE INDEX UX_Claims_ActivePerUser
ON dbo.Claims(ItemId, ClaimantId)
WHERE Status <> 'Rejected';
GO


-- =====================================================
-- Lookup Data
-- =====================================================

INSERT INTO dbo.Categories(Name) VALUES
('Electronics'),
('Books & Notes'),
('ID & Cards'),
('Keys'),
('Bags & Wallets'),
('Clothing'),
('Water Bottles'),
('Stationery'),
('Jewellery & Accessories'),
('Other');


INSERT INTO dbo.Locations(Name) VALUES
('Main Library'),
('Central Cafeteria'),
('Science Building'),
('Engineering Building'),
('Admin Building'),
('Sports Complex'),
('Football Field'),
('Student Center'),
('Boys Hostel'),
('Girls Hostel'),
('Main Gate'),
('Bus Stop');


-- =====================================================
-- Sample Users
-- All sample passwords: Password@123
-- Admin is created by the seed script
-- =====================================================

INSERT INTO dbo.Users(FullName, Email, StudentId, PasswordHash) VALUES
('Ayesha Rahman','ayesha@campus.edu','2021-0001','$2a$10$Zu1xBrjE1T9Ju.iEeQOXXetMSFTzXGgMQ3D9DwrrQJ2YmS.ql7jXS'),
('Tanvir Hossain','tanvir@campus.edu','2021-0002','$2a$10$Zu1xBrjE1T9Ju.iEeQOXXetMSFTzXGgMQ3D9DwrrQJ2YmS.ql7jXS'),
('Nusrat Jahan','nusrat@campus.edu','2022-0003','$2a$10$Zu1xBrjE1T9Ju.iEeQOXXetMSFTzXGgMQ3D9DwrrQJ2YmS.ql7jXS'),
('Rafiq Ahmed','rafiq@campus.edu','2022-0004','$2a$10$Zu1xBrjE1T9Ju.iEeQOXXetMSFTzXGgMQ3D9DwrrQJ2YmS.ql7jXS');


-- =====================================================
-- Sample Items
-- Dates are relative so matching always has fresh data
-- =====================================================

DECLARE @d DATE;
SET @d = CAST(SYSUTCDATETIME() AS DATE);

INSERT INTO dbo.Items
(UserId, CategoryId, LocationId, Title, Description, ReportType, EventDate, Status)
VALUES
(1,1,1,'Black Samsung Galaxy phone','Black Samsung phone with a cracked corner and a blue case. Lost near the third-floor study desks.','Lost',DATEADD(DAY,-3,@d),'Open'),
(2,1,1,'Black phone found in library','Black Samsung phone with blue case, found on a study desk. Handed to no one yet.','Found',DATEADD(DAY,-2,@d),'Open'),
(2,3,2,'Student ID card','Student ID card found near the cafeteria counter.','Found',DATEADD(DAY,-5,@d),'Open'),
(3,3,2,'Lost student ID card','Lost my student ID card, last seen at the cafeteria.','Lost',DATEADD(DAY,-6,@d),'Open'),
(3,4,3,'Set of keys with red keychain','Three keys on a red keychain with a small torch.','Found',DATEADD(DAY,-8,@d),'Open'),
(4,5,11,'Brown leather wallet','Brown leather wallet lost near the main gate, contains some cards.','Lost',DATEADD(DAY,-4,@d),'Open'),
(1,7,6,'Steel water bottle','Silver steel water bottle with a sticker, found in the sports complex.','Found',DATEADD(DAY,-10,@d),'Resolved'),
(4,2,4,'Database Systems textbook','Textbook with yellow highlights and a name on the first page.','Found',DATEADD(DAY,-1,@d),'Open'),
(2,6,8,'Grey hoodie','Grey zip-up hoodie left in the student center.','Lost',DATEADD(DAY,-12,@d),'Open');


-- =====================================================
-- Sample Claims
-- =====================================================

INSERT INTO dbo.Claims
(ItemId, ClaimantId, Explanation, Status, ReviewedAt, ReviewedBy)
VALUES
(2,1,'This is my phone; I lost it on the third floor of the library. The case has a dent.','Pending',NULL,NULL),
(3,3,'This is my ID card from the cafeteria. The student ID is 2022-0003.','Pending',NULL,NULL),
(7,3,'The bottle is mine, I forgot it after practice. It has a fox sticker on the base.','Approved',SYSUTCDATETIME(),1);


-- Item 2 and 3 have pending claims

UPDATE dbo.Items
SET Status = 'Claim Pending'
WHERE ItemId IN (2,3);
GO


PRINT 'FindItDB created. Next: run "npm run seed:admin" in /backend to create the admin account.';
GO
