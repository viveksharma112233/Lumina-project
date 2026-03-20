const Incident = require("../models/Incident");

exports.createIncident = async (req, res) => {
  try {
    const { title, description, severity, metricsSnapshot } = req.body;

    const incident = await Incident.create({
      title,
      description,
      severity,
      metricsSnapshot,
      createdBy: req.user._id,
    });

    const io = req.app.get("io");
    io.emit("new-incident", incident);

    res.status(201).json(incident);
  } catch (error) {
    res.status(500).json({ message: "Failed to create incident", error: error.message });
  }
};

exports.getIncidents = async (req, res) => {
  try {
    const { status, severity, page = 1, limit = 10 } = req.query;
    const query = {};

    if (status) query.status = status;
    if (severity) query.severity = severity;

    const incidents = await Incident.find(query)
      .populate("createdBy", "name email avatar")
      .populate("assignedTo", "name email avatar")
      .sort({ createdAt: -1 })
      .limit(limit * 1)
      .skip((page - 1) * limit);

    const total = await Incident.countDocuments(query);

    res.status(200).json({
      incidents,
      totalPages: Math.ceil(total / limit),
      currentPage: page,
    });
  } catch (error) {
    res.status(500).json({ message: "Failed to fetch incidents", error: error.message });
  }
};

exports.updateIncident = async (req, res) => {
  try {
    const { status, resolution, assignedTo } = req.body;
    const incident = await Incident.findById(req.params.id);

    if (!incident) return res.status(404).json({ message: "Incident not found" });

    if (status) incident.status = status;
    if (assignedTo) incident.assignedTo = assignedTo;

    if (status === "resolved" && !incident.resolvedAt) {
      incident.resolvedAt = Date.now();
      incident.resolvedBy = req.user._id;
      incident.resolution = resolution || "Resolved without comments";
    }

    await incident.save();
    req.app.get("io").emit("incident-updated", incident);

    res.status(200).json(incident);
  } catch (error) {
    res.status(500).json({ message: "Failed to update incident", error: error.message });
  }
};

// 👑 NEW: Delete Incident Function
exports.deleteIncident = async (req, res) => {
  try {
    const incident = await Incident.findById(req.params.id);

    if (!incident) {
      return res.status(404).json({ message: "Incident not found" });
    }

    // Remove the incident from the database
    await incident.deleteOne();
    
    res.status(200).json({ message: "Incident permanently deleted" });
  } catch (error) {
    res.status(500).json({ message: "Failed to delete incident", error: error.message });
  }
};