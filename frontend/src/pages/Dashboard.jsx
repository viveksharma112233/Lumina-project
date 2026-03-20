import React, { useState, useEffect } from "react";
import {
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  AreaChart,
  Area,
} from "recharts";
import { Server, Cpu, HardDrive } from "lucide-react";
import { useSocket } from "../context/SocketContext";
import toast, { Toaster } from "react-hot-toast";

// --- HELPER FUNCTIONS ---
const generateInitialData = () => {
  return Array.from({ length: 20 }, (_, i) => ({
    time: new Date(Date.now() - (20 - i) * 2000).toLocaleTimeString([], {
      hour12: false,
    }),
    cpu: Math.floor(Math.random() * 30) + 10,
    memory: Math.floor(Math.random() * 20) + 40,
    latency: Math.floor(Math.random() * 100) + 20,
  }));
};

// --- STAT CARD COMPONENT ---
const StatCard = ({ title, value, unit, icon: Icon, colorTheme }) => {
  const themes = {
    blue: {
      bg: "bg-blue-50 dark:bg-blue-900/20",
      text: "text-blue-600 dark:text-blue-400",
    },
    purple: {
      bg: "bg-purple-50 dark:bg-purple-900/20",
      text: "text-purple-600 dark:text-purple-400",
    },
    green: {
      bg: "bg-green-50 dark:bg-green-900/20",
      text: "text-green-600 dark:text-green-400",
    },
  };

  const theme = themes[colorTheme] || themes.blue;

  return (
    <div className="bg-white dark:bg-dark-card p-6 rounded-2xl border border-gray-100 dark:border-dark-border shadow-sm hover:shadow-md transition-all duration-300">
      <div className="flex items-center justify-between mb-4">
        <h3 className="text-gray-500 dark:text-gray-400 font-semibold tracking-wide text-sm uppercase">
          {title}
        </h3>
        <div className={`p-3 rounded-xl ${theme.bg}`}>
          <Icon className={`w-6 h-6 ${theme.text}`} />
        </div>
      </div>
      <div className="flex items-baseline gap-2">
        <span className="text-4xl font-extrabold text-gray-900 dark:text-white">
          {value}
        </span>
        <span className="text-md font-medium text-gray-500 dark:text-gray-400">
          {unit}
        </span>
      </div>
    </div>
  );
};

// --- MAIN DASHBOARD COMPONENT ---
const Dashboard = () => {
  const socket = useSocket();
  const [metrics, setMetrics] = useState(generateInitialData());
  const [currentStats, setCurrentStats] = useState({
    cpu: 0,
    memory: 0,
    latency: 0,
  });

  // NEW: State to track actual connection status
  const [isConnected, setIsConnected] = useState(false);

  useEffect(() => {
    if (!socket) return;

    // 1. Check initial connection status
    setIsConnected(socket.connected);

    // 2. Listen for real-time connection drops/connects
    const handleConnect = () => setIsConnected(true);
    const handleDisconnect = () => setIsConnected(false);

    socket.on("connect", handleConnect);
    socket.on("disconnect", handleDisconnect);

    // 3. Listen for live metrics
    socket.on("live-metrics", (data) => {
      const newPoint = {
        time: new Date(data.timestamp).toLocaleTimeString([], {
          hour12: false,
        }),
        cpu: data.cpu,
        memory: data.memory,
        latency: data.latency,
      };

      setCurrentStats(newPoint);

      setMetrics((prev) => {
        const newData = [...prev, newPoint];
        if (newData.length > 20) newData.shift();
        return newData;
      });
    });

    // 4. Listen for ML Anomaly Predictions & force chart spike
    socket.on("ml-alert", (alert) => {
      if (alert.predictedFailure) {
        toast.error(
          `CRITICAL ANOMALY DETECTED!\nCPU spiked to ${alert.metrics.cpu}%`,
          {
            duration: 8000,
            position: "top-right",
            style: {
              background: "#ef4444",
              color: "#fff",
              fontWeight: "bold",
              padding: "16px",
              borderRadius: "12px",
            },
            iconTheme: { primary: "#fff", secondary: "#ef4444" },
          },
        );

        // Force the dashboard stats to spike visually
        const anomalyPoint = {
          time: new Date(alert.timestamp).toLocaleTimeString([], {
            hour12: false,
          }),
          cpu: alert.metrics.cpu,
          memory: alert.metrics.memory,
          latency: alert.metrics.latency,
        };

        setCurrentStats(anomalyPoint);
        setMetrics((prev) => {
          const newData = [...prev, anomalyPoint];
          if (newData.length > 20) newData.shift();
          return newData;
        });
      }
    });

    // Cleanup listeners when component unmounts
    return () => {
      socket.off("connect", handleConnect);
      socket.off("disconnect", handleDisconnect);
      socket.off("live-metrics");
      socket.off("ml-alert");
    };
  }, [socket]);

  return (
    <div className="p-2 space-y-8 animate-in fade-in duration-500">
      <Toaster />

      {/* Header section */}
      <div className="flex justify-between items-center bg-white dark:bg-dark-card p-6 rounded-2xl shadow-sm border border-gray-100 dark:border-dark-border">
        <h1 className="text-3xl font-bold text-gray-900 dark:text-white">
          System Pulse
        </h1>
        <div className="flex items-center gap-3 px-4 py-2 bg-gray-50 dark:bg-gray-800 rounded-full">
          <span className="relative flex h-3 w-3">
            {/* UPDATED: Now uses isConnected state */}
            {isConnected && (
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full opacity-75 bg-green-400"></span>
            )}
            <span
              className={`relative inline-flex rounded-full h-3 w-3 ${isConnected ? "bg-green-500" : "bg-red-500"}`}
            ></span>
          </span>
          <span className="text-sm font-bold text-gray-700 dark:text-gray-300">
            {isConnected ? "Live Server Connected" : "Disconnected"}
          </span>
        </div>
      </div>

      {/* Stats Grid */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <StatCard
          title="CPU Usage"
          value={currentStats.cpu}
          unit="%"
          icon={Cpu}
          colorTheme="blue"
        />
        <StatCard
          title="Memory Usage"
          value={currentStats.memory}
          unit="%"
          icon={HardDrive}
          colorTheme="purple"
        />
        <StatCard
          title="Avg Latency"
          value={currentStats.latency}
          unit="ms"
          icon={Server}
          colorTheme="green"
        />
      </div>

      {/* Main Chart */}
      <div className="bg-white dark:bg-dark-card p-8 rounded-2xl border border-gray-100 dark:border-dark-border shadow-sm h-[450px]">
        <h3 className="text-xl font-bold text-gray-900 dark:text-white mb-6">
          Resource Utilization Trends
        </h3>
        <ResponsiveContainer width="100%" height="100%" minHeight={300}>
          <AreaChart
            data={metrics}
            margin={{ top: 10, right: 10, left: -20, bottom: 0 }}
          >
            <defs>
              <linearGradient id="colorCpu" x1="0" y1="0" x2="0" y2="1">
                <stop offset="5%" stopColor="#3b82f6" stopOpacity={0.4} />
                <stop offset="95%" stopColor="#3b82f6" stopOpacity={0} />
              </linearGradient>
              <linearGradient id="colorMemory" x1="0" y1="0" x2="0" y2="1">
                <stop offset="5%" stopColor="#a855f7" stopOpacity={0.4} />
                <stop offset="95%" stopColor="#a855f7" stopOpacity={0} />
              </linearGradient>
            </defs>
            <CartesianGrid
              strokeDasharray="3 3"
              stroke="#cbd5e1"
              opacity={0.3}
              vertical={false}
            />
            <XAxis
              dataKey="time"
              stroke="#64748b"
              fontSize={12}
              tickMargin={12}
              axisLine={false}
              tickLine={false}
            />
            <YAxis
              stroke="#64748b"
              fontSize={12}
              axisLine={false}
              tickLine={false}
            />
            <Tooltip
              contentStyle={{
                backgroundColor: "#1e293b",
                border: "none",
                borderRadius: "12px",
                color: "#f8fafc",
                boxShadow: "0 4px 6px -1px rgb(0 0 0 / 0.1)",
              }}
              itemStyle={{ color: "#f8fafc", fontWeight: "bold" }}
            />
            <Area
              type="monotone"
              dataKey="cpu"
              stroke="#3b82f6"
              strokeWidth={3}
              fillOpacity={1}
              fill="url(#colorCpu)"
              animationDuration={300}
            />
            <Area
              type="monotone"
              dataKey="memory"
              stroke="#a855f7"
              strokeWidth={3}
              fillOpacity={1}
              fill="url(#colorMemory)"
              animationDuration={300}
            />
          </AreaChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
};

export default Dashboard;
