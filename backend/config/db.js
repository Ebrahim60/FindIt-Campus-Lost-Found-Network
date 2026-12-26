import sql from "mssql";

let poolPromise = null;

// Connect to SQL Server (one shared pool for the whole app)
export const connectDB = () => {
    if (!poolPromise) {
        const config = {
            server: process.env.DB_SERVER,
            port: Number(process.env.DB_PORT) || 1433,
            database: process.env.DB_NAME,
            user: process.env.DB_USER,
            password: process.env.DB_PASSWORD,
            options: {
                encrypt: process.env.DB_ENCRYPT === "true",
                trustServerCertificate: process.env.DB_TRUST_SERVER_CERT !== "false",
            },
            pool: {
                max: 10,
                min: 0,
                idleTimeoutMillis: 30000,
            },
        };

        poolPromise = new sql.ConnectionPool(config)
            .connect()
            .catch((error) => {
                // allow a retry on the next request
                poolPromise = null;
                throw error;
            });
    }

    return poolPromise;
};

// Run a parameterized query. params: { name: value } or { name: [sql.Type, value] }
export const runQuery = async (text, params = {}, tx = null) => {
    const request = tx ? new sql.Request(tx) : (await connectDB()).request();

    for (const [name, value] of Object.entries(params)) {
        if (Array.isArray(value)) {
            request.input(name, value[0], value[1]);
        } else {
            request.input(name, value);
        }
    }

    const result = await request.query(text);
    return result.recordset || [];
};

// Run several queries as one unit. Rolls back if anything throws.
export const withTransaction = async (work) => {
    const tx = new sql.Transaction(await connectDB());
    await tx.begin();

    try {
        const result = await work(tx);
        await tx.commit();
        return result;
    } catch (error) {
        try {
            await tx.rollback();
        } catch (rollbackError) {
            // transaction was already rolled back
        }
        throw error;
    }
};

export { sql };
