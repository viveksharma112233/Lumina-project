import React, { useEffect } from "react";
import {
  BrowserRouter as Router,
  Routes,
  Route,
  Navigate,
} from "react-router-dom";
import { useSelector } from "react-redux";
import { Toaster } from "react-hot-toast";
import Incidents from "./pages/Incidents";

// Import our newly created pages and layout
import Login from "./pages/Login";
import Dashboard from "./pages/Dashboard";
import Settings from "./pages/Settings";
import MainLayout from "./components/layout/MainLayout";

// Protected Route Wrapper - Redirects to login if not authenticated
const ProtectedRoute = ({ children, allowedRoles }) => {
  const { isAuthenticated, userInfo } = useSelector((state) => state.auth);

  if (!isAuthenticated) {
    return <Navigate to="/login" replace />;
  }

  if (allowedRoles && !allowedRoles.includes(userInfo.role)) {
    return <Navigate to="/unauthorized" replace />;
  }

  return children;
};

function App() {
  const { theme } = useSelector((state) => state.auth);

  // Initialize Tailwind Dark Mode based on Redux state on load
  useEffect(() => {
    if (theme === "dark") {
      document.documentElement.classList.add("dark");
    } else {
      document.documentElement.classList.remove("dark");
    }
  }, [theme]);

  return (
    <Router>
      <div className="min-h-screen bg-gray-50 dark:bg-dark-bg text-gray-900 dark:text-dark-text transition-colors duration-200">
        <Toaster position="top-right" />
        <Routes>
          {/* Public Route */}
          <Route path="/login" element={<Login />} />

          {/* Protected Routes wrapped in the MainLayout */}
          <Route
            path="/"
            element={
              <ProtectedRoute allowedRoles={["admin", "engineer"]}>
                <MainLayout />
              </ProtectedRoute>
            }
          >
            {/* The Dashboard loads inside the Layout's <Outlet /> */}
            <Route index element={<Dashboard />} />
            <Route path="incidents" element={<Incidents />} />

            {/* We will add the Incidents page here next! */}
            {/* <Route path="incidents" element={<Incidents />} /> */}
          </Route>

          <Route path="/settings" element={<Settings />} />

          {/* Catch-all redirect */}
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </div>
    </Router>
  );
}

export default App;
