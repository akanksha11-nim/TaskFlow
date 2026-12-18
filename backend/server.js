
const express = require("express");
const cors = require("cors");
const dotenv = require("dotenv");
const helmet = require("helmet");

dotenv.config();

const validateEnv = require("./config/validateEnv");
const config = validateEnv();
const connectDB = require("./config/db");
const taskRoutes = require("./routes/taskRoutes");
const authRoutes = require("./routes/authRoutes");
const errorMiddleware = require("./middleware/errorMiddleware");
const ApiError = require("./utils/ApiError");

const app = express();

// Middleware
app.use(helmet());
app.use(cors({
  origin(origin, callback) {
    if (!origin || config.corsOrigins.includes(origin)) {
      return callback(null, true);
    }

    return callback(new ApiError(403, "Origin not allowed"));
  },
  methods: ["GET", "POST", "PUT", "DELETE"],
  allowedHeaders: ["Content-Type", "Authorization"]
}));
app.use(express.json());

// Database connection
connectDB();

// Test route
app.get("/", (req, res) => {
  res.send("TaskFlow Backend is Running!");
});

// Authentication APIs
app.use("/api/auth", authRoutes);

// Protected Task APIs
app.use("/api/tasks", taskRoutes);

// Centralized API error handling
app.use(errorMiddleware);

// Server
app.listen(config.port, () => {
  console.log(`Server running on port ${config.port}`);
});