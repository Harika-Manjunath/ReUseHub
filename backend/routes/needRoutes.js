
const express = require("express");
const router = express.Router();

const {
  createNeed,
  getNeeds,
  getOrganizationNeeds
} = require("../controllers/needController");

const authMiddleware = require("../middleware/authMiddleware");

router.post("/", authMiddleware, createNeed);
router.get("/organization", authMiddleware, getOrganizationNeeds);
router.get("/", authMiddleware, getNeeds);

module.exports = router;
