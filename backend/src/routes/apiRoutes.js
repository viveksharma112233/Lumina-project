const express = require("express");
const router = express.Router();

// Import controllers and middleware
const { registerUser, loginUser } = require("../controllers/authController");
const {
  createIncident,
  getIncidents,
  updateIncident,
  deleteIncident, // 👈 Imported the new delete function
} = require("../controllers/incidentController");
const { protect, authorize } = require("../middleware/authMiddleware");

// --- Auth Routes ---
router.post("/auth/register", registerUser);
router.post("/auth/login", loginUser);

// --- Incident Routes ---
// GET and POST for all incidents (Requires user to be logged in)
router
  .route("/incidents")
  .post(protect, createIncident)
  .get(protect, getIncidents);

// Operations on a specific incident by ID
router
  .route("/incidents/:id")
  // PUT to update an incident status (Admins & Engineers)
  .put(protect, authorize("admin", "engineer"), updateIncident)

  // 👑 DELETE to completely remove an incident (Admins ONLY)
  .delete(protect, authorize("admin"), deleteIncident);

// --- Import Settings Controller ---
const {
  getSettings,
  updateSettings,
} = require("../controllers/settingsController");

// --- System Settings Routes ---
// Any logged-in user can read the settings (to see if maintenance mode is on)
router.get("/settings", protect, getSettings);

// ONLY Admins can modify the settings
router.put("/settings", protect, authorize("admin"), updateSettings);

// Export the router so server.js can use it!
module.exports = router;
