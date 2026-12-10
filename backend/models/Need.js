
const mongoose = require("mongoose");

const needSchema = new mongoose.Schema(
  {
    itemName: {
      type: String,
      required: true,
      trim: true
    },

    category: {
      type: String,
      required: true
    },

    // Original quantity requested by the organization
    quantity: {
      type: Number,
      required: true,
      min: 1
    },

    // Quantity that is still needed
    remainingQuantity: {
      type: Number,
      min: 0,
      default: function () {
        return this.quantity;
      }
    },

    receivedQuantity: {
      type: Number,
      min: 0,
      default: 0
    },

    description: {
      type: String,
      required: true
    },

    priority: {
      type: String,
      enum: ["Low", "Medium", "High"],
      default: "Medium"
    },

    organization: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true
    },

    organizationName: {
      type: String,
      required: true
    },

    status: {
      type: String,
      enum: ["Open", "Fulfilled"],
      default: "Open"
    }
  },
  { timestamps: true }
);

module.exports = mongoose.model("Need", needSchema);
