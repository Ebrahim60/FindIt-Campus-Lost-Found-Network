import { app } from "./app.js";
import { connectDB } from "./config/db.js";

const requiredEnv = ["DB_SERVER", "DB_NAME", "DB_USER", "DB_PASSWORD", "JWT_SECRET"];
const missingEnv = requiredEnv.filter((name) => !process.env[name]);

if (missingEnv.length > 0) {
    console.error(`Missing environment variables: ${missingEnv.join(", ")}`);
    console.error("Copy .env.example to .env and fill them in.");
    process.exit(1);
}

const PORT = process.env.PORT || 5000;

app.listen(PORT, async () => {
    console.log(`FindIt API listening on http://localhost:${PORT}`);

    try {
        await connectDB();
        console.log("Connected to SQL Server.");
    } catch (error) {
        // the server stays up, requests return 503 until the database is reachable
        console.error(`Could not connect to SQL Server yet: ${error.message}`);
    }
});
