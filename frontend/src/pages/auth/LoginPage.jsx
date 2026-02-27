import { useState } from "react";
import { useNavigate, Link } from "react-router-dom";
import { motion } from "framer-motion";
import { Mail, Lock, LogIn, Loader2 } from "lucide-react";
import { useAuth } from "../../context/AuthContext";
import toast from "react-hot-toast";

function LoginPage() {
    const navigate = useNavigate();
    const { login } = useAuth();
    const [email, setEmail] = useState("");
    const [password, setPassword] = useState("");
    const [loading, setLoading] = useState(false);

    const handleLogin = async (e) => {
        e.preventDefault();
        if (!email || !password) { toast.error("Please fill all fields"); return; }
        setLoading(true);
        try {
            await login(email, password);
            toast.success("Welcome back! 🚀");
            navigate("/dashboard");
        } catch (err) {
            const msg = err?.response?.data?.detail || "Login failed. Check your credentials.";
            toast.error(msg);
        } finally {
            setLoading(false);
        }
    };

    return (
        <div style={{ minHeight: "100vh", display: "flex", alignItems: "center", justifyContent: "center", padding: "6rem 1rem 2rem" }}>
            <motion.div
                initial={{ opacity: 0, y: 30, scale: 0.95 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                transition={{ duration: 0.6, ease: "easeOut" }}
                className="glass-indigo"
                style={{
                    width: "100%",
                    maxWidth: "440px",
                    padding: "2.5rem",
                }}
            >
                {/* Header */}
                <div style={{ textAlign: "center", marginBottom: "2rem" }}>
                    <motion.div
                        initial={{ scale: 0 }}
                        animate={{ scale: 1 }}
                        transition={{ delay: 0.2, type: "spring", stiffness: 200 }}
                        style={{
                            width: 56, height: 56,
                            background: "linear-gradient(135deg, #6366f1, #10b981)",
                            borderRadius: 16,
                            display: "flex", alignItems: "center", justifyContent: "center",
                            margin: "0 auto 1rem",
                            boxShadow: "0 0 30px rgba(99,102,241,0.5)",
                        }}
                    >
                        <LogIn size={26} color="white" />
                    </motion.div>
                    <h2 style={{ fontFamily: "Lexend", fontWeight: 800, fontSize: "1.8rem", color: "white", marginBottom: "0.4rem" }}>
                        Welcome Back
                    </h2>
                    <p style={{ color: "#94a3b8", fontSize: "0.9rem" }}>Sign in to your account</p>
                </div>

                {/* Form */}
                <form onSubmit={handleLogin} style={{ display: "flex", flexDirection: "column", gap: "1.2rem" }}>
                    <div>
                        <label style={{ display: "block", color: "#94a3b8", fontSize: "0.8rem", fontWeight: 600, marginBottom: "0.5rem", letterSpacing: "0.05em", textTransform: "uppercase" }}>
                            Email
                        </label>
                        <div style={{ position: "relative" }}>
                            <Mail size={16} style={{ position: "absolute", left: 14, top: "50%", transform: "translateY(-50%)", color: "#6366f1" }} />
                            <input
                                type="email"
                                className="input-glass"
                                placeholder="you@example.com"
                                value={email}
                                onChange={e => setEmail(e.target.value)}
                                style={{ paddingLeft: "2.5rem" }}
                            />
                        </div>
                    </div>

                    <div>
                        <label style={{ display: "block", color: "#94a3b8", fontSize: "0.8rem", fontWeight: 600, marginBottom: "0.5rem", letterSpacing: "0.05em", textTransform: "uppercase" }}>
                            Password
                        </label>
                        <div style={{ position: "relative" }}>
                            <Lock size={16} style={{ position: "absolute", left: 14, top: "50%", transform: "translateY(-50%)", color: "#6366f1" }} />
                            <input
                                type="password"
                                className="input-glass"
                                placeholder="Your password"
                                value={password}
                                onChange={e => setPassword(e.target.value)}
                                style={{ paddingLeft: "2.5rem" }}
                            />
                        </div>
                    </div>

                    <motion.button
                        whileHover={{ scale: 1.02, y: -2 }}
                        whileTap={{ scale: 0.98 }}
                        type="submit"
                        disabled={loading}
                        className="btn-primary-glass btn-magnetic"
                        style={{ width: "100%", marginTop: "0.5rem", display: "flex", alignItems: "center", justifyContent: "center", gap: "0.5rem", padding: "0.9rem" }}
                    >
                        {loading ? <><Loader2 size={18} className="animate-spin" style={{ animation: "spin 1s linear infinite" }} /> Signing in...</> : "Sign In →"}
                    </motion.button>
                </form>

                <div style={{ textAlign: "center", marginTop: "1.5rem", color: "#64748b", fontSize: "0.875rem" }}>
                    Don't have an account?{" "}
                    <Link to="/signup" style={{ color: "#818cf8", fontWeight: 600, textDecoration: "none" }}>
                        Sign Up
                    </Link>
                </div>

                {/* Decorative glow */}
                <div style={{
                    position: "absolute", width: 200, height: 200, borderRadius: "50%",
                    background: "radial-gradient(circle, rgba(99,102,241,0.15) 0%, transparent 70%)",
                    bottom: -80, right: -60, pointerEvents: "none",
                }} />
            </motion.div>
        </div>
    );
}

export default LoginPage;
