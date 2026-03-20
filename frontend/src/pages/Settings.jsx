import React, { useState, useEffect } from "react";
import { useSelector } from "react-redux";
import { ShieldAlert, Save, Sliders, Bell, ServerCrash } from "lucide-react";
import toast, { Toaster } from "react-hot-toast";
import api from "../services/api";

const Settings = () => {
  const { userInfo } = useSelector((state) => state.auth);
  const isAdmin = userInfo?.role === "admin";

  const [settings, setSettings] = useState({
    cpuThreshold: 85,
    memoryThreshold: 80,
    maintenanceMode: false,
    emailAlerts: true,
  });
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    // Only fetch settings if they are an admin, otherwise they see the restricted screen anyway
    if (isAdmin) {
      const fetchSettings = async () => {
        try {
          const { data } = await api.get("/settings", {
            headers: { Authorization: `Bearer ${userInfo.token}` },
          });
          setSettings(data);
        } catch (error) {
          toast.error("Failed to load system settings");
        } finally {
          setLoading(false);
        }
      };
      fetchSettings();
    }
  }, [isAdmin, userInfo.token]);

  const handleSave = async () => {
    setSaving(true);
    try {
      await api.put("/settings", settings, {
        headers: { Authorization: `Bearer ${userInfo.token}` },
      });
      toast.success("System configurations saved securely!");
    } catch (error) {
      toast.error(error.response?.data?.message || "Failed to save settings");
    } finally {
      setSaving(false);
    }
  };

  // 🛑 RBAC RESTRICTION: Kick out Engineers!
  if (!isAdmin) {
    return (
      <div className="flex flex-col items-center justify-center h-[80vh] animate-in fade-in duration-500">
        <div className="p-6 bg-red-50 dark:bg-red-500/10 rounded-full mb-6">
          <ShieldAlert className="w-16 h-16 text-red-500" />
        </div>
        <h1 className="text-3xl font-bold text-gray-900 dark:text-white mb-2">
          Access Restricted
        </h1>
        <p className="text-gray-500 dark:text-gray-400 max-w-md text-center">
          You are currently logged in as a System Engineer. Only Administrators
          have the clearance to modify core system configurations.
        </p>
      </div>
    );
  }

  return (
    <div className="p-6 max-w-4xl animate-in fade-in duration-500">
      <Toaster />

      <div className="mb-8">
        <h1 className="text-3xl font-bold text-gray-900 dark:text-white mb-2">
          System Settings
        </h1>
        <p className="text-gray-500 dark:text-gray-400">
          Configure ML anomaly thresholds and system-wide alerts.
        </p>
      </div>

      {loading ? (
        <div className="text-center p-8 text-gray-500">
          Loading configurations...
        </div>
      ) : (
        <div className="space-y-6">
          {/* Threshold Settings */}
          <div className="bg-white dark:bg-dark-card p-6 rounded-2xl border border-gray-200 dark:border-dark-border shadow-sm">
            <div className="flex items-center gap-3 mb-6 pb-4 border-b border-gray-100 dark:border-dark-border">
              <Sliders className="w-6 h-6 text-blue-500" />
              <h2 className="text-xl font-semibold text-gray-900 dark:text-white">
                Alert Thresholds
              </h2>
            </div>

            <div className="space-y-6">
              <div>
                <label className="flex justify-between text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                  <span>CPU Usage Warning Limit</span>
                  <span className="text-blue-600 font-bold">
                    {settings.cpuThreshold}%
                  </span>
                </label>
                <input
                  type="range"
                  min="50"
                  max="99"
                  value={settings.cpuThreshold}
                  onChange={(e) =>
                    setSettings({
                      ...settings,
                      cpuThreshold: parseInt(e.target.value),
                    })
                  }
                  className="w-full h-2 bg-gray-200 rounded-lg appearance-none cursor-pointer dark:bg-gray-700 accent-blue-600"
                />
              </div>

              <div>
                <label className="flex justify-between text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                  <span>Memory Usage Warning Limit</span>
                  <span className="text-purple-600 font-bold">
                    {settings.memoryThreshold}%
                  </span>
                </label>
                <input
                  type="range"
                  min="50"
                  max="99"
                  value={settings.memoryThreshold}
                  onChange={(e) =>
                    setSettings({
                      ...settings,
                      memoryThreshold: parseInt(e.target.value),
                    })
                  }
                  className="w-full h-2 bg-gray-200 rounded-lg appearance-none cursor-pointer dark:bg-gray-700 accent-purple-600"
                />
              </div>
            </div>
          </div>

          {/* Core System Controls */}
          <div className="bg-white dark:bg-dark-card p-6 rounded-2xl border border-gray-200 dark:border-dark-border shadow-sm">
            <div className="flex items-center gap-3 mb-6 pb-4 border-b border-gray-100 dark:border-dark-border">
              <ServerCrash className="w-6 h-6 text-red-500" />
              <h2 className="text-xl font-semibold text-gray-900 dark:text-white">
                System Controls
              </h2>
            </div>

            <div className="space-y-4">
              <label className="flex items-center justify-between p-4 border border-gray-100 dark:border-dark-border rounded-xl cursor-pointer hover:bg-gray-50 dark:hover:bg-gray-800/50 transition">
                <div className="flex items-center gap-3">
                  <Bell className="w-5 h-5 text-gray-500" />
                  <div>
                    <h3 className="font-semibold text-gray-900 dark:text-white">
                      Email Notifications
                    </h3>
                    <p className="text-sm text-gray-500">
                      Send an email when ML detects a critical anomaly.
                    </p>
                  </div>
                </div>
                <input
                  type="checkbox"
                  checked={settings.emailAlerts}
                  onChange={(e) =>
                    setSettings({ ...settings, emailAlerts: e.target.checked })
                  }
                  className="w-5 h-5 text-blue-600 rounded focus:ring-blue-500 cursor-pointer"
                />
              </label>

              <label className="flex items-center justify-between p-4 border border-red-100 dark:border-red-900/30 bg-red-50/50 dark:bg-red-900/10 rounded-xl cursor-pointer hover:bg-red-50 dark:hover:bg-red-900/20 transition">
                <div className="flex items-center gap-3">
                  <ShieldAlert className="w-5 h-5 text-red-500" />
                  <div>
                    <h3 className="font-semibold text-red-700 dark:text-red-400">
                      Maintenance Mode
                    </h3>
                    <p className="text-sm text-red-500/80 dark:text-red-400/80">
                      Pause all incoming server metrics and ML evaluations.
                    </p>
                  </div>
                </div>
                <input
                  type="checkbox"
                  checked={settings.maintenanceMode}
                  onChange={(e) =>
                    setSettings({
                      ...settings,
                      maintenanceMode: e.target.checked,
                    })
                  }
                  className="w-5 h-5 text-red-600 rounded border-red-300 focus:ring-red-500 cursor-pointer"
                />
              </label>
            </div>
          </div>

          {/* Action Buttons */}
          <div className="flex justify-end">
            <button
              onClick={handleSave}
              disabled={saving}
              className="flex items-center gap-2 px-6 py-3 bg-blue-600 hover:bg-blue-700 text-white font-semibold rounded-xl transition shadow-sm disabled:opacity-50"
            >
              <Save className="w-5 h-5" />
              {saving ? "Saving..." : "Save Configurations"}
            </button>
          </div>
        </div>
      )}
    </div>
  );
};

export default Settings;
