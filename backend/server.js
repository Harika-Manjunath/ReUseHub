const express = require("express");
const cors = require("cors");
const mongoose = require("mongoose");
require("dotenv").config();

console.log("Starting ReUseHub backend...");
console.log("Node.js version:", process.version);
console.log("Mongoose version:", mongoose.version);

const app = express();

app.use(cors());
app.use(express.json());

// Test route
app.get("/", (req, res) => {
  res.send("ReUseHub Backend is Running!");
});

// API routes
app.use("/api/auth", require("./routes/authRoutes"));
app.use("/api/needs", require("./routes/needRoutes"));
app.use("/api/donations", require("./routes/donationRoutes"));

// Start server
const startServer = async () => {
  try {
    if (!process.env.MONGO_URI) {
      throw new Error("MONGO_URI is missing");
    }

    await mongoose.connect(process.env.MONGO_URI);

    console.log("MongoDB Atlas Connected Successfully!");

    const PORT = process.env.PORT || 5000;

    app.listen(PORT, "0.0.0.0", () => {
      console.log(`Server running on port ${PORT}`);
    });
   } catch (error) {
  console.error("Backend startup failed:", error.message);

  if (error.reason?.servers) {
    for (const [address, server] of error.reason.servers) {
      console.error("MongoDB server:", address);
      console.error(
        "Connection detail:",
        server.error?.message || "No additional details"
      );
    }
  }

  process.exit(1);
}
};

startServer();