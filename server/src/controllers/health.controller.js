// Checks whether the API can reach the configured Prisma database.
import { prisma } from "../lib/prisma.js";

export async function checkDatabaseConnection() {
  try {
    await prisma.$queryRaw`SELECT 1`;
    return { connected: true };
  } catch {
    // Keep database credentials and raw connection errors out of responses.
    return {
      connected: false,
      error: "Database connection check failed",
    };
  }
}

export async function getHealth(req, res) {
  const database = await checkDatabaseConnection();

  if (!database.connected) {
    return res.status(503).json({
      status: "error",
      database: "disconnected",
      message: "DB not connected",
      error: database.error,
    });
  }

  return res.status(200).json({
    status: "ok",
    database: "connected",
    message: "DB connected",
    time: new Date().toISOString(),
  });
}
