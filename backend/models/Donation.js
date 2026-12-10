
const mongoose = require("mongoose");

const donationSchema = new mongoose.Schema(
  {
    // The requirement this donation is for
    need: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Need",
      default: null
    },

    donor: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true
    },

    donorName: {
      type: String,
      required: true
    },

    itemName: {
      type: String,
      required: true
    },

    category: {
      type: String,
      required: true
    },

    quantity: {
      type: Number,
      required: true,
      min: 1
    },

    description: {
      type: String,
      default: ""
    },

    location: {
      type: String,
      default: ""
    },

    message: {
      type: String,
      default: ""
    },

    requestedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      default: null
    },

    organizationName: {
      type: String,
      default: ""
    },

    status: {
      type: String,
      enum: [
        "Available",
        "Offered",
        "Requested",
        "Accepted",
        "Rejected",
        "Completed"
      ],
      default: "Available"
    }
  },
  { timestamps: true }
);

module.exports = mongoose.model("Donation", donationSchema);
