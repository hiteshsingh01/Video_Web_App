import dotenv from "dotenv";
import path from "path";
import { z } from "zod";

// Determine which .env file to load based on NODE_ENV
const nodeEnv = process.env.NODE_ENV || "development";
const envFile = nodeEnv === "production" ? ".env.production" : ".env.development";
const envPath = path.resolve(process.cwd(), envFile);

// Load the selected environment file
dotenv.config({ path: envPath });

// Fallback to default .env if specific file doesn't exist, to prevent immediate crashes
if (nodeEnv === "development") {
  dotenv.config({ path: path.resolve(process.cwd(), ".env") });
}

// Gracefully provide safe development defaults on process.env before validation
process.env.DATABASE_URL = process.env.DATABASE_URL || "postgresql://postgres:postgres@localhost:5432/zarek_db?schema=public";
process.env.JWT_SECRET = process.env.JWT_SECRET || "CHANGE_THIS_SECRET_IN_PRODUCTION";

// Define the schema for validation
const envSchema = z.object({
  NODE_ENV: z.enum(["development", "production", "test"]).default("development"),
  PORT: z.coerce.number().default(3000),
  DATABASE_URL: z.string().min(1, "DATABASE_URL is required for PostgreSQL connection."),
  JWT_SECRET: z.string().min(8, "JWT_SECRET must be at least 8 characters long."),
  REDIS_URL: z.string().optional().default("redis://localhost:6379"),
  GEMINI_API_KEY: z.string().optional(),
  ENABLE_DEV_SEED: z.preprocess((val) => val === "true" || val === true, z.boolean()).default(false),
  APP_URL: z.string().default("http://localhost:3000"),
});

export type EnvConfig = z.infer<typeof envSchema>;

let parsedEnv: EnvConfig;

try {
  parsedEnv = envSchema.parse(process.env);
  console.log(`[Config] Environment loaded and validated successfully from ${envFile}`);
} catch (error) {
  if (error instanceof z.ZodError) {
    console.error("\n❌ [CRITICAL] Environment Validation Failed!");
    console.error("The following environment variables are missing or invalid:");
    error.issues.forEach((err) => {
      console.error(`  - ${err.path.join(".")}: ${err.message}`);
    });
    console.error("\nApplication is stopping. Please set these in your .env file.\n");
  } else {
    console.error("\n❌ [CRITICAL] Unknown error during environment validation:", error);
  }
  process.exit(1);
}

export const env = parsedEnv;
