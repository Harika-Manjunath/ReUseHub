
const Donation = require("../models/Donation");
const Need = require("../models/Need");

exports.createDonation = async (req, res) => {
  try {
    if (req.user.role !== "donor") {
      return res.status(403).json({
        message: "Only donors can offer donations."
      });
    }

    const { needId, quantity, message } = req.body;

    if (!needId || !quantity || Number(quantity) < 1) {
      return res.status(400).json({
        message: "Please provide a valid quantity."
      });
    }

    const need = await Need.findOne({
      _id: needId,
      status: "Open"
    });

    if (!need) {
      return res.status(404).json({
        message: "Requirement not found or no longer open."
      });
    }

    const donation = await Donation.create({
      need: need._id,
      donor: req.user.id,
      donorName: req.user.name || "Donor",
      itemName: need.itemName,
      quantity: Number(quantity),
      message: message || ""
    });

    res.status(201).json({
      message: "Donation offer submitted successfully!",
      donation
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

exports.getMyDonations = async (req, res) => {
  try {
    const donations = await Donation.find({
      donor: req.user.id
    }).sort({ createdAt: -1 });

    res.json(donations);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

exports.getOrganizationDonations = async (req, res) => {
  try {
    if (req.user.role !== "organization") {
      return res.status(403).json({
        message: "Only organizations can view these offers."
      });
    }

    const needs = await Need.find({
      organization: req.user.id
    }).select("_id");

    const needIds = needs.map((need) => need._id);

    const donations = await Donation.find({
      need: { $in: needIds }
    }).sort({ createdAt: -1 });

    res.json(donations);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};
