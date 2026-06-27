import { PrismaClient } from "@prisma/client";

declare global {
  // eslint-disable-next-line no-var
  var prismaGlobal: PrismaClient | undefined;
}

export const prisma =
  globalThis.prismaGlobal ||
  new PrismaClient({
    log: ["error"],
  });

if (process.env.NODE_ENV !== "production") {
  globalThis.prismaGlobal = prisma;
}

let dbConnected = false;
let isChecking = false;

export function setDbConnected(value: boolean) {
  dbConnected = value;
}

export async function checkDbConnection(): Promise<boolean> {
  if (dbConnected) return true;
  if (isChecking) return false;

  isChecking = true;
  try {
    // Attempt a simple raw query to verify database availability
    await prisma.$queryRaw`SELECT 1`;
    // Attempt to query the User table to verify tables exist (schema is migrated)
    await prisma.user.findFirst().catch((e) => {
      // Throw if the query fails so we fall back to memory
      throw new Error(`Tables not found or migrated: ${e.message}`);
    });
    dbConnected = true;
    console.log("[Database] Connected successfully to PostgreSQL database and verified tables.");
  } catch (err: any) {
    dbConnected = false;
    console.warn(`[Database] PostgreSQL database is offline or not migrated (${err.message}). Using mock in-memory fallback.`);
  } finally {
    isChecking = false;
  }
  return dbConnected;
}

export const isDbConnected = () => dbConnected;
