const mongoose = require("mongoose");

const settingsSchema = new mongoose.Schema(
  {
    cpuThreshold: { type: Number, default: 85 },
    memoryThreshold: { type: Number, default: 80 },
    maintenanceMode: { type: Boolean, default: false },
    emailAlerts: { type: Boolean, default: true },
  },
  { timestamps: true },
);

module.exports = mongoose.model("Settings", settingsSchema);
