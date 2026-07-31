import "dotenv/config";
import app from "./src/app.js";

const PORT = process.env.PORT || 5000;

const REQUIRED_ENV = ["SUPABASE_URL", "SUPABASE_ANON_KEY"];
for (const key of REQUIRED_ENV) {
  if (!process.env[key]) {
    console.log(`FATAL: Missing required environment variable: ${key}`);
    process.exit(1);
  }
}

app.listen(PORT, () => {
  console.log(
    `Server running in ${process.env.NODE_ENV} mode on http://localhost:${PORT}`,
  );
});
