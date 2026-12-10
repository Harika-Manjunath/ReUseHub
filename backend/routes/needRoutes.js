
const express = require("express");
const router = express.Router();

const {
  createNeed,
  getNeeds
} = require("../controllers/needController");

const authMiddleware = require("../middleware/authMiddleware");

router.post("/", authMiddleware, createNeed);
router.get("/", authMiddleware, getNeeds);

module.exports = router;
