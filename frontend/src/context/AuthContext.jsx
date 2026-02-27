import { createContext, useContext, useState, useEffect, useCallback } from "react";
import axios from "axios";
import toast from "react-hot-toast";

const BASE_URL = import.meta.env.VITE_API_BASE_URL || "http://localhost:8000";

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
    const [user, setUser] = useState(null);       // { id, name, email }
    const [isSignedIn, setIsSignedIn] = useState(false);
    const [loading, setLoading] = useState(true);

    // On mount, rehydrate from sessionStorage
    useEffect(() => {
        const stored = sessionStorage.getItem("auth_user");
        if (stored) {
            try {
                const parsed = JSON.parse(stored);
                setUser(parsed);
                setIsSignedIn(true);
            } catch {
                sessionStorage.removeItem("auth_user");
            }
        }
        // Legacy cleanup: wipe local storage to force session validation
        localStorage.removeItem("auth_user");
        localStorage.removeItem("isAuthenticated");
        setLoading(false);
    }, []);

    const login = async (email, password) => {
        const res = await axios.post(`${BASE_URL}/auth/login`, { email, password });
        const userData = res.data; // { id, name, email }
        setUser(userData);
        setIsSignedIn(true);
        sessionStorage.setItem("auth_user", JSON.stringify(userData));
        return userData;
    };

    const register = async (name, email, password) => {
        const res = await axios.post(`${BASE_URL}/auth/register`, { name, email, password });
        const userData = res.data;
        setUser(userData);
        setIsSignedIn(true);
        sessionStorage.setItem("auth_user", JSON.stringify(userData));
        return userData;
    };

    const logout = useCallback(() => {
        setUser(null);
        setIsSignedIn(false);
        sessionStorage.removeItem("auth_user");
    }, []);

    // Session inactivity timeout
    useEffect(() => {
        if (!isSignedIn) return;

        let warningTimeout;
        let logoutTimeout;

        const INACTIVITY_LIMIT_MS = 30 * 60 * 1000; // 30 minutes
        const WARNING_LIMIT_MS = 25 * 60 * 1000; // 25 minutes

        const forceLogout = () => {
            toast.error("You have been logged out due to inactivity.", { duration: 5000 });
            logout();
            // Force redirect to login page
            window.location.href = "/login";
        };

        const showWarning = () => {
            toast("You will be logged out in 5 mins due to inactivity.", { icon: "⚠️", duration: 5000 });
        };

        const resetTimers = () => {
            clearTimeout(warningTimeout);
            clearTimeout(logoutTimeout);
            warningTimeout = setTimeout(showWarning, WARNING_LIMIT_MS);
            logoutTimeout = setTimeout(forceLogout, INACTIVITY_LIMIT_MS);
        };

        const handleInteract = () => resetTimers();

        resetTimers();

        const events = ['mousemove', 'mousedown', 'keypress', 'scroll', 'touchstart', 'click'];
        events.forEach(evt => window.addEventListener(evt, handleInteract));

        return () => {
            clearTimeout(warningTimeout);
            clearTimeout(logoutTimeout);
            events.forEach(evt => window.removeEventListener(evt, handleInteract));
        };
    }, [isSignedIn, logout]);

    return (
        <AuthContext.Provider value={{ user, isSignedIn, loading, login, register, logout }}>
            {children}
        </AuthContext.Provider>
    );
}

export function useAuth() {
    const ctx = useContext(AuthContext);
    if (!ctx) throw new Error("useAuth must be used inside AuthProvider");
    return ctx;
}

export default AuthContext;
