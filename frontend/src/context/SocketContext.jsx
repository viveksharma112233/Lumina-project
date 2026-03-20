import React, { createContext, useContext, useEffect, useState } from "react";
import { io } from "socket.io-client";
import { useSelector } from "react-redux";

const SocketContext = createContext();

export const useSocket = () => useContext(SocketContext);

export const SocketProvider = ({ children }) => {
  const [socket, setSocket] = useState(null);
  const { userInfo } = useSelector((state) => state.auth);

  useEffect(() => {
    if (userInfo) {
      // 1. Get the URL from .env (e.g., http://localhost:5000/api)
      const envUrl =
        import.meta.env.VITE_BACKEND_URL || "http://localhost:5000/api";

      // 2. Strip '/api' from the end so Socket.io connects to the base server (http://localhost:5000)
      const SOCKET_URL = envUrl.replace(/\/api$/, "");

      const newSocket = io(SOCKET_URL, {
        reconnectionAttempts: 5,
        reconnectionDelay: 1000,
      });

      newSocket.on("connect", () => {
        console.log(`✅ Connected to Socket server: ${newSocket.id}`);
        newSocket.emit("join-dashboard", userInfo.role);
      });

      setSocket(newSocket);

      return () => {
        newSocket.disconnect();
      };
    } else if (socket) {
      socket.disconnect();
      setSocket(null);
    }
  }, [userInfo]);

  return (
    <SocketContext.Provider value={socket}>{children}</SocketContext.Provider>
  );
};
