const Settings = require("../models/Settings");

// GET /api/settings - Fetch system settings (creates defaults if none exist)
exports.getSettings = async (req, res) => {
  try {
    let settings = await Settings.findOne();
    if (!settings) {
      settings = await Settings.create({});
    }
    res.status(200).json(settings);
  } catch (error) {
    res
      .status(500)
      .json({ message: "Failed to fetch settings", error: error.message });
  }
};

// PUT /api/settings - Update system settings (Admins Only)
exports.updateSettings = async (req, res) => {
  try {
    const { cpuThreshold, memoryThreshold, maintenanceMode, emailAlerts } =
      req.body;

    let settings = await Settings.findOne();
    if (!settings) settings = new Settings();

    settings.cpuThreshold = cpuThreshold ?? settings.cpuThreshold;
    settings.memoryThreshold = memoryThreshold ?? settings.memoryThreshold;
    settings.maintenanceMode = maintenanceMode ?? settings.maintenanceMode;
    settings.emailAlerts = emailAlerts ?? settings.emailAlerts;

    await settings.save();

    res
      .status(200)
      .json({ message: "Settings updated successfully", settings });
  } catch (error) {
    res
      .status(500)
      .json({ message: "Failed to update settings", error: error.message });
  }
};
