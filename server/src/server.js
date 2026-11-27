import dotenv from "dotenv";

dotenv.config({ path: new URL("../.env", import.meta.url) });

const port = process.env.PORT || 4000;
const baseUrl = `http://localhost:${port}`;
const [{ default: app }, { checkDatabaseConnection }] = await Promise.all([
  import("./app.js"),
  import("./controllers/health.controller.js"),
]);

async function startServer() {
  const database = await checkDatabaseConnection();

  app.listen(port, () => {
    console.log(`GridPulse API listening on ${baseUrl}`);
    console.log(
      database.connected
        ? "Database: connected"
        : "Database: NOT connected - check server/.env",
    );
    console.log(`Health check: ${baseUrl}/api/health`);
  });
}

startServer();
