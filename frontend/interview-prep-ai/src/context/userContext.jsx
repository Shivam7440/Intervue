import React, { createContext, useState, useEffect, useCallback } from "react";
import toast from "react-hot-toast";
import axiosInstance from "../utils/axiosInstance";
import { API_PATHS } from "../utils/apiPaths";

// eslint-disable-next-line react-refresh/only-export-components
export const UserContext = createContext();

// Auto-logout after 15 minutes of inactivity
const INACTIVITY_TIMEOUT_MS = 15 * 60 * 1000;
const LAST_ACTIVITY_KEY = "lastActivity";
const CACHED_USER_KEY = "userProfile";

const isSessionExpired = () => {
  const lastActivity = localStorage.getItem(LAST_ACTIVITY_KEY);
  if (!lastActivity) return false;
  return Date.now() - Number(lastActivity) > INACTIVITY_TIMEOUT_MS;
};

const UserProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  const clearUser = useCallback(() => {
    setUser(null);
    localStorage.removeItem("token");
    localStorage.removeItem(LAST_ACTIVITY_KEY);
    localStorage.removeItem(CACHED_USER_KEY);
  }, []);

  const updateUser = useCallback((userData) => {
    setUser(userData);
    localStorage.setItem("token", userData.token);
    localStorage.setItem(LAST_ACTIVITY_KEY, Date.now().toString());
    localStorage.setItem(CACHED_USER_KEY, JSON.stringify(userData));
    setLoading(false);
  }, []);

  // Initial auth check (uses cached profile for instant render, refreshes in background)
  useEffect(() => {
    const accessToken = localStorage.getItem("token");
    if (!accessToken) {
      setLoading(false);
      return;
    }

    if (isSessionExpired()) {
      clearUser();
      setLoading(false);
      return;
    }

    const cached = localStorage.getItem(CACHED_USER_KEY);
    if (cached) {
      try {
        setUser(JSON.parse(cached));
        setLoading(false);
      } catch {
        localStorage.removeItem(CACHED_USER_KEY);
      }
    }

    localStorage.setItem(LAST_ACTIVITY_KEY, Date.now().toString());

    const fetchUser = async () => {
      try {
        const response = await axiosInstance.get(API_PATHS.AUTH.GET_PROFILE);
        setUser(response.data);
        localStorage.setItem(CACHED_USER_KEY, JSON.stringify(response.data));
      } catch (error) {
        console.error("User not authenticated", error);
        clearUser();
      } finally {
        setLoading(false);
      }
    };

    fetchUser();
  }, [clearUser]);

  // Track user activity and auto-logout on inactivity
  useEffect(() => {
    if (!user) return;

    let lastWrite = Date.now();

    const recordActivity = () => {
      const now = Date.now();
      if (now - lastWrite > 30000) {
        localStorage.setItem(LAST_ACTIVITY_KEY, now.toString());
        lastWrite = now;
      }
    };

    const handleLogoutForInactivity = () => {
      clearUser();
      toast("Logged out due to inactivity.");
      if (window.location.pathname !== "/") {
        window.location.href = "/";
      }
    };

    const checkInactivity = () => {
      if (isSessionExpired()) {
        handleLogoutForInactivity();
      }
    };

    const handleVisibilityChange = () => {
      if (document.visibilityState === "visible") {
        checkInactivity();
      }
    };

    const events = ["mousemove", "keydown", "mousedown", "touchstart", "scroll"];
    events.forEach((evt) => window.addEventListener(evt, recordActivity, { passive: true }));
    document.addEventListener("visibilitychange", handleVisibilityChange);

    const intervalId = window.setInterval(checkInactivity, 30000);

    return () => {
      events.forEach((evt) => window.removeEventListener(evt, recordActivity));
      document.removeEventListener("visibilitychange", handleVisibilityChange);
      window.clearInterval(intervalId);
    };
  }, [user, clearUser]);

  return (
    <UserContext.Provider value={{ user, loading, updateUser, clearUser }}>
      {children}
    </UserContext.Provider>
  );
};

export default UserProvider;
