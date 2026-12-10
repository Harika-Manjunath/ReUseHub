
const express = require("express");
const jwt = require("jsonwebtoken");
const Donation = require("../models/Donation");
const Need = require("../models/Need");
const User = require("../models/User");

const router = express.Router();

// AUTHENTICATION
const auth = (req, res, next) => {
  try {
    const token = req.headers.authorization?.split(" ")[1];

    if (!token) {
      return res.status(401).json({ message: "Login required" });
    }

    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    req.user = decoded;
    next();

  } catch (error) {
    return res.status(401).json({ message: "Invalid token" });
  }
};

const getUserId = (user) => user.id || user.userId || user._id;
const getRole = (user) => String(user.role || "").toLowerCase();


// DONOR: VIEW MY DONATIONS
router.get("/my", auth, async (req, res) => {
  try {
    if (getRole(req.user) !== "donor") {
      return res.status(403).json({ message: "Donors only" });
    }

    const donations = await Donation.find({
      donor: getUserId(req.user)
    })
      .populate("need")
      .sort({ createdAt: -1 });

    res.json(donations);

  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});


// ORGANIZATION: VIEW OFFERS RECEIVED FOR ITS NEEDS
router.get("/organization", auth, async (req, res) => {
  try {
    if (getRole(req.user) !== "organization") {
      return res.status(403).json({
        message: "Organizations only"
      });
    }

    const needs = await Need.find({
      organization: getUserId(req.user)
    }).select("_id");

    const needIds = needs.map((need) => need._id);

    const donations = await Donation.find({
      need: { $in: needIds }
    })
      .populate("donor", "name email")
      .populate("need")
      .sort({ createdAt: -1 });

    res.json(donations);

  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});


// DONOR: OFFER ITEMS FOR A SPECIFIC REQUIREMENT
router.post("/:needId/offer", auth, async (req, res) => {
  let updatedNeed = null;

  try {
    if (getRole(req.user) !== "donor") {
      return res.status(403).json({
        message: "Only donors can make donation offers."
      });
    }

    const quantity = Number(req.body.quantity);
    const { message, location } = req.body;

    if (!Number.isInteger(quantity) || quantity < 1) {
      return res.status(400).json({
        message: "Enter a valid donation quantity."
      });
    }

    const donor = await User.findById(getUserId(req.user));

    if (!donor) {
      return res.status(404).json({ message: "Donor not found." });
    }

    const duplicateOffer = await Donation.findOne({
      need: req.params.needId,
      donor: donor._id,
      quantity,
      status: "Offered"
    });

    if (duplicateOffer) {
      return res.status(409).json({
        message: "You already submitted this donation offer."
      });
    }

    // Atomically reserve the offered quantity.
    updatedNeed = await Need.findOneAndUpdate(
      {
        _id: req.params.needId,
        status: "Open",
        remainingQuantity: { $gte: quantity }
      },
      {
        $inc: { remainingQuantity: -quantity }
      },
      { new: true }
    );

    if (!updatedNeed) {
      return res.status(400).json({
        message: "This requirement is unavailable or the quantity exceeds what is still needed."
      });
    }

    const donation = await Donation.create({
      need: updatedNeed._id,
      donor: donor._id,
      donorName: donor.name,
      itemName: updatedNeed.itemName,
      category: updatedNeed.category,
      quantity,
      message: message || "",
      description: message || "",
      location: location || "",
      requestedBy: updatedNeed.organization,
      organizationName: updatedNeed.organizationName,
      status: "Offered"
    });

    res.status(201).json({
      message: "Donation offer submitted successfully!",
      donation,
      remainingQuantity: updatedNeed.remainingQuantity
    });

  } catch (error) {
    // Restore quantity if saving the donation failed.
    if (updatedNeed) {
      await Need.findByIdAndUpdate(updatedNeed._id, {
        $inc: { remainingQuantity: Number(req.body.quantity) },
        $set: { status: "Open" }
      });
    }

    res.status(500).json({ message: error.message });
  }
});


// ORGANIZATION: ACCEPT OR REJECT A DONATION OFFER
router.patch("/:id/offer-status", auth, async (req, res) => {
  try {
    if (getRole(req.user) !== "organization") {
      return res.status(403).json({
        message: "Only organizations can manage offers."
      });
    }

    const { status } = req.body;

    if (!["Accepted", "Rejected"].includes(status)) {
      return res.status(400).json({
        message: "Choose Accepted or Rejected."
      });
    }

    const currentDonation = await Donation.findById(req.params.id);

    if (!currentDonation || !currentDonation.need) {
      return res.status(404).json({
        message: "Donation offer not found."
      });
    }

    const need = await Need.findOne({
      _id: currentDonation.need,
      organization: getUserId(req.user)
    });

    if (!need) {
      return res.status(403).json({
        message: "You cannot manage this offer."
      });
    }

    if (currentDonation.status !== "Offered") {
      return res.status(400).json({
        message: "This offer has already been processed."
      });
    }

    const donation = await Donation.findOneAndUpdate(
      { _id: req.params.id, status: "Offered" },
      { $set: { status } },
      { new: true }
    );

    if (!donation) {
      return res.status(400).json({
        message: "This offer has already been processed."
      });
    }

    if (status === "Accepted") {
      const updatedNeed = await Need.findByIdAndUpdate(
        donation.need,
        { $inc: { receivedQuantity: donation.quantity } },
        { new: true }
      );

      if (updatedNeed.receivedQuantity >= updatedNeed.quantity) {
        updatedNeed.status = "Fulfilled";
        await updatedNeed.save();
      }
    }

    // Rejected quantity becomes needed again.
    if (status === "Rejected") {
      const restoredNeed = await Need.findByIdAndUpdate(
        need._id,
        {
          $inc: { remainingQuantity: donation.quantity },
          $set: { status: "Open" }
        },
        { new: true }
      );
      need.remainingQuantity = restoredNeed.remainingQuantity;
      need.status = restoredNeed.status;
    }

    res.json({
      message: `Donation offer ${status.toLowerCase()} successfully.`,
      donation,
      remainingQuantity: need.remainingQuantity
    });

  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// IMPACT STATISTICS (REAL MONGODB DATA)
router.get("/stats", auth, async (req, res) => {
  try {
    const role = getRole(req.user);
    const userId = getUserId(req.user);

    if (role === "donor") {
      const donations = await Donation.find({ donor: userId });
      const organizations = new Set(
        donations
          .filter((donation) => donation.need || donation.requestedBy)
          .map((donation) => String(donation.requestedBy || donation.need))
      );

      const totalQuantity = donations
        .filter((donation) => ["Accepted", "Completed"].includes(donation.status))
        .reduce((sum, donation) => sum + donation.quantity, 0);

      const acceptedDonations = donations.filter(
        (donation) => donation.status === "Accepted"
      ).length;
      const completedDonations = donations.filter(
        (donation) => donation.status === "Completed"
      ).length;

      const needIds = donations
        .map((donation) => donation.need)
        .filter(Boolean);
      const needs = await Need.find({ _id: { $in: needIds } }).select("organization");
      const supportedOrganizations = new Set(
        needs.map((need) => String(need.organization)).filter(Boolean)
      );

      return res.json({
        totalQuantityDonated: totalQuantity,
        offersSubmitted: donations.filter((donation) => donation.need).length,
        acceptedDonations,
        completedDonations,
        organizationsSupported: supportedOrganizations.size
      });
    }

    if (role === "organization") {
      const needs = await Need.find({ organization: userId });
      const needIds = needs.map((need) => need._id);
      const donations = await Donation.find({ need: { $in: needIds } });

      const receivedQuantity = donations
        .filter((donation) => ["Accepted", "Completed"].includes(donation.status))
        .reduce((sum, donation) => sum + donation.quantity, 0);

      return res.json({
        requirementsPosted: needs.length,
        totalQuantityRequested: needs.reduce((sum, need) => sum + need.quantity, 0),
        totalQuantityReceived: receivedQuantity,
        fulfilledRequirements: needs.filter((need) => need.status === "Fulfilled").length,
        uniqueDonors: new Set(
          donations
            .filter((donation) => donation.donor)
            .map((donation) => String(donation.donor))
        ).size
      });
    }

    return res.status(403).json({ message: "Invalid role for impact statistics." });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});


// VIEW ALL DONATIONS (EXISTING FEATURE)
router.get("/", auth, async (req, res) => {
  try {
    const donations = await Donation.find()
      .populate("donor", "name email")
      .populate("requestedBy", "name email")
      .sort({ createdAt: -1 });

    res.json(donations);

  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});


// DONOR: CREATE A GENERAL DONATION LISTING (EXISTING FEATURE)
router.post("/", auth, async (req, res) => {
  try {
    if (getRole(req.user) !== "donor") {
      return res.status(403).json({
        message: "Only donors can add donations"
      });
    }

    const {
      itemName,
      category,
      quantity,
      description,
      location
    } = req.body;

    if (!itemName || !category || !quantity || Number(quantity) < 1) {
      return res.status(400).json({
        message: "Enter valid donation details"
      });
    }

    const donor = await User.findById(getUserId(req.user));

    if (!donor) {
      return res.status(404).json({ message: "Donor not found" });
    }

    const donation = await Donation.create({
      donor: donor._id,
      donorName: donor.name,
      itemName,
      category,
      quantity: Number(quantity),
      description: description || "",
      location: location || "",
      status: "Available"
    });

    res.status(201).json(donation);

  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});


// ORGANIZATION: REQUEST A GENERAL DONATION (EXISTING FEATURE)
router.post("/:id/request", auth, async (req, res) => {
  try {
    if (getRole(req.user) !== "organization") {
      return res.status(403).json({
        message: "Only organizations can request donations"
      });
    }

    const donation = await Donation.findById(req.params.id);

    if (!donation) {
      return res.status(404).json({ message: "Donation not found" });
    }

    if (donation.status !== "Available") {
      return res.status(400).json({
        message: "Donation is no longer available"
      });
    }

    const organization = await User.findById(getUserId(req.user));

    donation.status = "Requested";
    donation.requestedBy = organization._id;
    donation.organizationName =
      organization.organizationName || organization.name;

    await donation.save();

    res.json({
      message: "Donation requested successfully",
      donation
    });

  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});


// DONOR: UPDATE GENERAL DONATION STATUS (EXISTING FEATURE)
router.patch("/:id/status", auth, async (req, res) => {
  try {
    if (getRole(req.user) !== "donor") {
      return res.status(403).json({ message: "Only donors can update donation status." });
    }

    const { status } = req.body;
    const donation = await Donation.findOne({
      _id: req.params.id,
      donor: getUserId(req.user)
    });

    if (!donation) {
      return res.status(404).json({ message: "Donation not found" });
    }

    if (String(donation.donor) !== String(getUserId(req.user))) {
      return res.status(403).json({ message: "Not authorized" });
    }

    if (!["Accepted", "Completed"].includes(status)) {
      return res.status(400).json({ message: "Invalid status" });
    }

    if (status === "Accepted" && donation.status !== "Requested") {
      return res.status(400).json({ message: "No pending request" });
    }

    if (status === "Completed" && donation.status !== "Accepted") {
      return res.status(400).json({
        message: "Accept the request first"
      });
    }

    donation.status = status;
    await donation.save();

    res.json({ message: "Status updated", donation });

  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

module.exports = router;
