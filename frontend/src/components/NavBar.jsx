import { useNavigate } from "react-router-dom";
import { useState } from "react";
import { BookOpen, Menu, X, LayoutDashboard, LogOut, User, Sparkles } from "lucide-react";
import { useAuth } from "../context/AuthContext";
import { motion, AnimatePresence } from "framer-motion";

function NavBar() {
    const navigate = useNavigate();
    const { user, isSignedIn, logout } = useAuth();
    const [isMenuOpen, setIsMenuOpen] = useState(false);

    const handleLogOut = () => {
        logout();
        setIsMenuOpen(false);
        navigate("/");
    };

    const nav = (path) => {
        navigate(path);
        setIsMenuOpen(false);
    };

    return (
        <motion.nav
            initial={{ y: -80, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            transition={{ duration: 0.6, ease: "easeOut" }}
            style={{
                position: "fixed",
                top: 0,
                left: 0,
                right: 0,
                zIndex: 1000,
                background: "rgba(2, 6, 23, 0.7)",
                backdropFilter: "blur(20px)",
                WebkitBackdropFilter: "blur(20px)",
                borderBottom: "1px solid rgba(99, 102, 241, 0.2)",
                boxShadow: "0 4px 30px rgba(0,0,0,0.3)",
                padding: "0.85rem 0",
            }}
        >
            <div className="container-fluid" style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
                {/* Brand */}
                <motion.div
                    whileHover={{ scale: 1.05 }}
                    onClick={() => nav("/")}
                    style={{ display: "flex", alignItems: "center", gap: "0.6rem", cursor: "pointer" }}
                >
                    <div style={{
                        background: "linear-gradient(135deg, #f43f5e 0%, #8b5cf6 50%, #3b82f6 100%)",
                        borderRadius: "12px",
                        padding: "8px",
                        display: "flex",
                        alignItems: "center",
                        boxShadow: "0 4px 20px rgba(139, 92, 246, 0.5)",
                        border: "1px solid rgba(255, 255, 255, 0.2)"
                    }}>
                        <Sparkles size={20} color="white" strokeWidth={2.5} />
                    </div>
                    <span style={{
                        fontFamily: "Lexend, sans-serif",
                        fontWeight: 800,
                        fontSize: "1.2rem",
                        letterSpacing: "-0.03em",
                        background: "linear-gradient(135deg, #ffffff 0%, #e2e8f0 100%)",
                        WebkitBackgroundClip: "text",
                        WebkitTextFillColor: "transparent",
                        backgroundClip: "text",
                        display: "flex",
                        alignItems: "center",
                        gap: "4px"
                    }}>
                        Schedulo - TimeTable
                        <span style={{
                            background: "linear-gradient(135deg, #f43f5e 0%, #8b5cf6 100%)",
                            WebkitBackgroundClip: "text",
                            WebkitTextFillColor: "transparent",
                            backgroundClip: "text",
                        }}>
                            AI
                        </span>
                    </span>
                </motion.div>

                {/* Desktop nav */}
                <div style={{ display: "flex", alignItems: "center", gap: "0.75rem" }} className="desktop-nav">
                    {isSignedIn ? (
                        <>
                            <motion.button
                                whileHover={{ scale: 1.03, y: -2 }}
                                onClick={() => nav("/dashboard")}
                                style={{
                                    display: "flex", alignItems: "center", gap: "0.4rem",
                                    background: "rgba(99,102,241,0.1)",
                                    border: "1px solid rgba(99,102,241,0.3)",
                                    color: "#c7d2fe",
                                    borderRadius: "10px",
                                    padding: "0.5rem 1.2rem",
                                    cursor: "pointer",
                                    fontFamily: "Lexend",
                                    fontWeight: 500,
                                    fontSize: "0.9rem",
                                    transition: "all 0.2s",
                                }}
                            >
                                <LayoutDashboard size={16} /> Dashboard
                            </motion.button>

                            <div style={{
                                display: "flex", alignItems: "center", gap: "0.5rem",
                                background: "rgba(16,185,129,0.1)",
                                border: "1px solid rgba(16,185,129,0.25)",
                                borderRadius: "10px", padding: "0.45rem 1rem",
                            }}>
                                <User size={15} color="#10b981" />
                                <span style={{ color: "#6ee7b7", fontFamily: "Lexend", fontWeight: 600, fontSize: "0.85rem" }}>
                                    {user?.name?.split(" ")[0]}
                                </span>
                            </div>

                            <motion.button
                                whileHover={{ scale: 1.03, y: -2 }}
                                onClick={handleLogOut}
                                style={{
                                    display: "flex", alignItems: "center", gap: "0.4rem",
                                    background: "rgba(251,113,133,0.1)",
                                    border: "1px solid rgba(251,113,133,0.3)",
                                    color: "#fda4af",
                                    borderRadius: "10px",
                                    padding: "0.5rem 1.2rem",
                                    cursor: "pointer",
                                    fontFamily: "Lexend",
                                    fontWeight: 500,
                                    fontSize: "0.9rem",
                                }}
                            >
                                <LogOut size={16} /> Logout
                            </motion.button>
                        </>
                    ) : (
                        <>
                            <motion.button
                                whileHover={{ scale: 1.03, y: -2 }}
                                onClick={() => nav("/login")}
                                style={{
                                    background: "rgba(255,255,255,0.06)",
                                    border: "1px solid rgba(255,255,255,0.15)",
                                    color: "white",
                                    borderRadius: "10px",
                                    padding: "0.5rem 1.4rem",
                                    cursor: "pointer",
                                    fontFamily: "Lexend",
                                    fontWeight: 500,
                                    fontSize: "0.9rem",
                                }}
                            >
                                Login
                            </motion.button>
                            <motion.button
                                whileHover={{ scale: 1.03, y: -2 }}
                                onClick={() => nav("/signup")}
                                className="btn-primary-glass btn-magnetic"
                                style={{ fontSize: "0.9rem", padding: "0.5rem 1.4rem" }}
                            >
                                Sign Up
                            </motion.button>
                        </>
                    )}
                </div>

                {/* Mobile hamburger */}
                <button
                    onClick={() => setIsMenuOpen(!isMenuOpen)}
                    style={{
                        display: "none",
                        background: "rgba(255,255,255,0.08)",
                        border: "1px solid rgba(255,255,255,0.15)",
                        color: "white",
                        borderRadius: "8px",
                        padding: "0.5rem",
                        cursor: "pointer",
                    }}
                    className="mobile-hamburger"
                >
                    {isMenuOpen ? <X size={22} /> : <Menu size={22} />}
                </button>
            </div>

            {/* Mobile menu */}
            <AnimatePresence>
                {isMenuOpen && (
                    <motion.div
                        initial={{ opacity: 0, y: -10 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0, y: -10 }}
                        style={{
                            background: "rgba(2,6,23,0.95)",
                            backdropFilter: "blur(20px)",
                            borderTop: "1px solid rgba(99,102,241,0.2)",
                            padding: "1rem",
                            display: "flex",
                            flexDirection: "column",
                            gap: "0.5rem",
                        }}
                    >
                        {isSignedIn ? (
                            <>
                                <div style={{ color: "#6ee7b7", fontFamily: "Lexend", fontWeight: 600, padding: "0.5rem 1rem", fontSize: "0.9rem" }}>
                                    👋 Hi, {user?.name?.split(" ")[0]}!
                                </div>
                                <button onClick={() => nav("/dashboard")} style={mobileBtn}>Dashboard</button>
                                <button onClick={handleLogOut} style={{ ...mobileBtn, color: "#fda4af" }}>Logout</button>
                            </>
                        ) : (
                            <>
                                <button onClick={() => nav("/login")} style={mobileBtn}>Login</button>
                                <button onClick={() => nav("/signup")} style={{ ...mobileBtn, background: "rgba(99,102,241,0.2)", borderColor: "rgba(99,102,241,0.4)" }}>Sign Up</button>
                            </>
                        )}
                    </motion.div>
                )}
            </AnimatePresence>

            <style>{`
                @media (max-width: 768px) {
                    .desktop-nav { display: none !important; }
                    .mobile-hamburger { display: flex !important; }
                }
            `}</style>
        </motion.nav>
    );
}

const mobileBtn = {
    background: "rgba(255,255,255,0.05)",
    border: "1px solid rgba(255,255,255,0.12)",
    color: "white",
    borderRadius: "10px",
    padding: "0.8rem 1rem",
    cursor: "pointer",
    fontFamily: "Lexend",
    fontWeight: 500,
    fontSize: "0.95rem",
    textAlign: "left",
    width: "100%",
};

export default NavBar;
