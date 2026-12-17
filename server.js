// ============================================
// server.js - Entry Point
// ============================================
// This is where the app starts. It:
//   1. Loads environment variables
//   2. Connects to MongoDB
//   3. Starts the Express server
// ============================================

// Load environment variables FIRST
import "dotenv/config";

// Import configured Express app and DB connection
import app from "./src/app.js";
import connectDB from "./src/config/db.config.js";
import { startEmailReminderScheduler } from "./src/services/email/reminder.scheduler.js";

const PORT = process.env.PORT || 5005;

// Only report the service as live after MongoDB is ready.
if (!process.env.VERCEL) {
  connectDB().then(() => {
    startEmailReminderScheduler();
    app.listen(PORT, '0.0.0.0', () => {
      console.error(`Server is running on port ${PORT}`);
      console.error(`Environment: ${process.env.NODE_ENV || "development"}`);
    });
  }).catch((err) => {
    console.error("MongoDB connection error:", err.message);
    process.exitCode = 1;
  });
}

export default app;
