const express = require("express");

const { env } = require("./config/env");
const { connectToDatabase } = require("./database/mongo");
const { createDashboardRouter } = require("./routes/dashboardRoutesV2");
const { startJobScheduler } = require("./scheduler/jobScheduler");

async function bootstrap() {
  const app = express();

  app.use(express.json());
  app.use(express.urlencoded({ extended: true }));

  try {
    await connectToDatabase();
  } catch (error) {
    console.error("MongoDB connection failed. Check MONGO_URI and ensure MongoDB is running.", error);
    process.exit(1);
  }

  app.get("/health", (req, res) => {
    res.json({
      ok: true,
      service: "job-hunter-bot",
      timestamp: new Date().toISOString()
    });
  });

  app.use("/", createDashboardRouter());

  app.listen(env.port, () => {
    console.log(`Job Hunter Automation Tool listening on port ${env.port}`);
  });

  startJobScheduler();
}

bootstrap().catch((error) => {
  console.error("Failed to bootstrap application", error);
  process.exit(1);
});
