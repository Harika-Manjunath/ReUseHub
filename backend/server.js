
const express = require("express");
const cors = require("cors");
const mongoose = require("mongoose");
require("dotenv").config();

const app = express();

app.use(cors());
app.use(express.json());

app.get("/", (req, res) => {
  res.send("ReUseHub Backend is Running!");
});

// Authentication routes
app.use("/api/auth", require("./routes/authRoutes"));
app.use("/api/needs", require("./routes/needRoutes"));
app.use("/api/donations", require("./routes/donationRoutes"));

mongoose.connect(process.env.MONGO_URI)
  .then(() => {
    console.log("MongoDB Connected Successfully!");

    const PORT = process.env.PORT || 5000;

    app.listen(PORT, () => {
      console.log(`Server running on port ${PORT}`);
    });
  })
  .catch((error) => {
    console.log("MongoDB Connection Failed:", error.message);
  });
const donationRoutes = require("./routes/donationRoutes");

app.use("/api/donations", donationRoutes);