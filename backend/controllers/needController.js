
const Need = require("../models/Need");
const User = require("../models/User");

// ORGANIZATION POSTS A REQUIREMENT
exports.createNeed = async (req, res) => {
  try {
    if (req.user.role !== "organization") {
      return res.status(403).json({
        message: "Only organizations can post requirements."
      });
    }

    const {
      itemName,
      category,
      quantity,
      description,
      priority
    } = req.body;

    if (
      !itemName ||
      !category ||
      !quantity ||
      Number(quantity) < 1 ||
      !description
    ) {
      return res.status(400).json({
        message: "Please enter valid requirement details."
      });
    }

    const organization = await User.findById(req.user.id);

    if (!organization) {
      return res.status(404).json({
        message: "Organization not found."
      });
    }

    const newNeed = await Need.create({
      itemName,
      category,
      quantity: Number(quantity),
      remainingQuantity: Number(quantity),
      description,
      priority,
      organization: organization._id,
      organizationName:
        organization.organizationName || organization.name,
      status: "Open"
    });

    res.status(201).json({
      message: "Requirement posted successfully!",
      need: newNeed
    });

  } catch (error) {
    res.status(500).json({
      message: error.message
    });
  }
};


// ORGANIZATION VIEWS ALL OF ITS POSTED REQUIREMENTS
exports.getOrganizationNeeds = async (req, res) => {
  try {
    if (req.user.role !== "organization") {
      return res.status(403).json({
        message: "Only organizations can view their requirements."
      });
    }

    const needs = await Need.find({
      organization: req.user.id
    }).sort({ createdAt: -1 });

    res.status(200).json(needs);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};


// DONORS VIEW OPEN REQUIREMENTS
exports.getNeeds = async (req, res) => {
  try {
    const needs = await Need.find({
      status: "Open",
      remainingQuantity: { $gt: 0 }
    }).sort({ createdAt: -1 });

    res.status(200).json(needs);

  } catch (error) {
    res.status(500).json({
      message: error.message
    });
  }
};
