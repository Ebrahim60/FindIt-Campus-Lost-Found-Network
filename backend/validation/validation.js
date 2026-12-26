// Allowed values
export const REPORT_TYPES = ["Lost", "Found"];
export const ITEM_STATUSES = ["Open", "Claim Pending", "Resolved"];
export const CLAIM_STATUSES = ["Pending", "Approved", "Rejected"];

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const DATE_REGEX = /^\d{4}-\d{2}-\d{2}$/;

const clean = (value) => (typeof value === "string" ? value.trim() : "");

// Check YYYY-MM-DD format
export const isDateString = (value) => {
    if (!DATE_REGEX.test(value)) return false;
    return !Number.isNaN(new Date(value + "T00:00:00Z").getTime());
};

// Validate register data
export const validateRegisterInput = (body = {}) => {
    const errors = {};

    const values = {
        fullName: clean(body.fullName),
        email: clean(body.email).toLowerCase(),
        studentId: clean(body.studentId),
        password: typeof body.password === "string" ? body.password : "",
    };

    if (values.fullName.length < 2 || values.fullName.length > 100) {
        errors.fullName = "Enter your full name (2-100 characters)";
    }

    if (!EMAIL_REGEX.test(values.email) || values.email.length > 150) {
        errors.email = "Enter a valid email address";
    }

    if (!/^[A-Za-z0-9-]{3,30}$/.test(values.studentId)) {
        errors.studentId = "Student ID must be 3-30 letters, numbers or dashes";
    }

    if (
        values.password.length < 8 ||
        !/[A-Za-z]/.test(values.password) ||
        !/\d/.test(values.password)
    ) {
        errors.password = "Password needs at least 8 characters with a letter and a number";
    }

    return { errors, values };
};

// Validate lost/found report data
export const validateItemInput = (body = {}) => {
    const errors = {};

    const values = {
        title: clean(body.title),
        description: clean(body.description),
        reportType: body.reportType,
        categoryId: Number(body.categoryId),
        locationId: Number(body.locationId),
        eventDate: clean(body.eventDate),
    };

    if (values.title.length < 3 || values.title.length > 120) {
        errors.title = "Title must be 3-120 characters";
    }

    if (values.description.length < 10 || values.description.length > 1000) {
        errors.description = "Description must be 10-1000 characters";
    }

    if (!REPORT_TYPES.includes(values.reportType)) {
        errors.reportType = "Choose Lost or Found";
    }

    if (!Number.isInteger(values.categoryId) || values.categoryId < 1) {
        errors.categoryId = "Choose a category";
    }

    if (!Number.isInteger(values.locationId) || values.locationId < 1) {
        errors.locationId = "Choose a location";
    }

    if (!isDateString(values.eventDate)) {
        errors.eventDate = "Enter a valid date";
    } else if (new Date(values.eventDate + "T00:00:00Z").getTime() > Date.now() + 24 * 60 * 60 * 1000) {
        errors.eventDate = "The date cannot be in the future";
    }


    return { errors, values };
};

// Validate claim data
export const validateClaimInput = (body = {}) => {
    const errors = {};

    const values = {
        explanation: clean(body.explanation),
    };

    if (values.explanation.length < 10 || values.explanation.length > 1000) {
        errors.explanation = "Explain why this is yours (10-1000 characters)";
    }


    return { errors, values };
};

// Returns a positive integer or null
export const parseId = (value) => {
    const id = Number(value);
    return Number.isInteger(id) && id > 0 ? id : null;
};

// Escape LIKE wildcards in search text
export const escapeLike = (text) =>
    String(text).trim().slice(0, 100).replace(/[%_[]/g, (char) => `[${char}]`);
