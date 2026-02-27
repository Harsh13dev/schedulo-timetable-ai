import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import axios from "axios";
import { Trash2, Plus, CalendarDays, Loader2, TrendingUp, Users, BookOpen, Clock } from "lucide-react";
import { motion } from "framer-motion";
import { useAuth } from "../context/AuthContext";
import Orb from "../styles/orb/Orb";
import toast from "react-hot-toast";

const BASE_URL = import.meta.env.VITE_API_BASE_URL || "http://localhost:8000";


// ── Stat Card ────────────────────────────────
function StatCard({ icon: Icon, label, value, color, delay }) {
    return (
        <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay }}
            style={{
                background: `${color}10`,
                border: `1px solid ${color}30`,
                borderRadius: 14,
                padding: "1.25rem",
                display: "flex", alignItems: "center", gap: "1rem",
            }}
        >
            <div style={{
                width: 42, height: 42,
                background: `${color}20`,
                borderRadius: 10,
                display: "flex", alignItems: "center", justifyContent: "center",
            }}>
                <Icon size={20} color={color} />
            </div>
            <div>
                <div style={{ fontFamily: "Lexend", fontWeight: 700, fontSize: "1.3rem", color: "white" }}>{value}</div>
                <div style={{ color: "#64748b", fontSize: "0.78rem" }}>{label}</div>
            </div>
        </motion.div>
    );
}

function Dashboard() {
    const navigate = useNavigate();
    const { user } = useAuth();
    const [timetables, setTimetables] = useState([]);
    const [isLoading, setIsLoading] = useState(false);
    const [deletingId, setDeletingId] = useState("");

    useEffect(() => {
        window.scrollTo(0, 0);
        if (user && user.id) {
            fetchTimetables();
        }
    }, [user]);

    const fetchTimetables = async () => {
        setIsLoading(true);
        try {
            const res = await axios.get(`${BASE_URL}/get-timetables/${user.id}`);
            setTimetables(res.data);
        } catch (err) {
            console.error(err);
        } finally {
            setIsLoading(false);
        }
    };

    const handleDelete = async (id) => {
        if (!window.confirm("Delete this timetable?")) return;
        setDeletingId(id);
        try {
            await axios.delete(`${BASE_URL}/delete-timetable/${id}`);
            setTimetables(prev => prev.filter(t => t._id !== id));
            toast.success("Timetable deleted");
        } catch {
            toast.error("Delete failed");
        } finally {
            setDeletingId("");
        }
    };

    const recentCount = timetables.length;

    return (
        <div style={{ minHeight: "100vh", paddingTop: "90px", paddingBottom: "4rem" }}>
            <div className="container-fluid">

                {/* ── Welcome Banner ─────────────────── */}
                <motion.div
                    initial={{ opacity: 0, y: -20 }}
                    animate={{ opacity: 1, y: 0 }}
                    style={{ marginBottom: "2.5rem" }}
                >
                    <h1 style={{ fontFamily: "Lexend", fontWeight: 800, fontSize: "clamp(1.6rem, 3vw, 2.2rem)", color: "white", marginBottom: "0.3rem" }}>
                        Welcome back, <span className="gradient-text-indigo">{user?.name?.split(" ")[0] || "Admin"}</span> 👋
                    </h1>
                    <p style={{ color: "#64748b", fontSize: "0.95rem" }}>Your timetable command center</p>
                </motion.div>

                {/* ── Bento Grid ──────────────────────── */}
                <div style={{
                    display: "grid",
                    gridTemplateColumns: "repeat(12, 1fr)",
                    gridTemplateRows: "auto",
                    gap: "1.25rem",
                }}>

                    {/* Create new — spans 5 cols */}
                    <motion.div
                        initial={{ opacity: 0, scale: 0.95 }}
                        animate={{ opacity: 1, scale: 1 }}
                        transition={{ delay: 0.1 }}
                        style={{
                            gridColumn: "span 5",
                            background: "rgba(99,102,241,0.06)",
                            backdropFilter: "blur(16px)",
                            border: "1px solid rgba(99,102,241,0.2)",
                            borderRadius: 20,
                            overflow: "hidden",
                            minHeight: 260,
                            display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center",
                            position: "relative",
                            cursor: "pointer",
                        }}
                        onClick={() => navigate("/create-choice")}
                        whileHover={{ scale: 1.02, borderColor: "rgba(99,102,241,0.5)" }}
                    >
                        <div style={{ width: 200, height: 200, position: "relative" }}>
                            <Orb hoverIntensity={0.5} rotateOnHover={true} hue={240} forceHoverState={false}>
                                <div style={{ textAlign: "center" }}>
                                    {/* <Plus size={28} color="white" /> */}
                                    <div style={{ fontFamily: "Lexend", fontWeight: 700, color: "white", marginTop: "0.2rem", fontSize: "0.95rem" }}>
                                        New Timetable
                                    </div>
                                </div>
                            </Orb>
                        </div>
                    </motion.div>

                    {/* Storage Stats — spans 7 cols */}
                    <motion.div
                        initial={{ opacity: 0, y: 20 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ delay: 0.2 }}
                        className="glass-indigo"
                        style={{ gridColumn: "span 7", padding: "1.75rem", display: "flex", flexDirection: "column", justifyContent: "center" }}
                    >
                        <h3 style={{ fontFamily: "Lexend", fontWeight: 700, color: "white", marginBottom: "1.5rem", fontSize: "1rem" }}>
                            📊 Storage Overview
                        </h3>
                        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "1.5rem" }}>
                            <StatCard icon={CalendarDays} label="Total Timetables" value={recentCount} color="#6366f1" delay={0.3} />
                            <StatCard icon={Clock} label="Last Generated" value={timetables[0] ? new Date(timetables[0].createdAt).toLocaleDateString() : "N/A"} color="#10b981" delay={0.35} />
                        </div>
                    </motion.div>

                    {/* Quick Actions — spans 4 */}
                    <motion.div
                        initial={{ opacity: 0, y: 20 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ delay: 0.3 }}
                        className="glass"
                        style={{ gridColumn: "span 4", padding: "1.75rem" }}
                    >
                        <h3 style={{ fontFamily: "Lexend", fontWeight: 700, color: "white", marginBottom: "1.25rem", fontSize: "1rem" }}>
                            ⚡ Quick Actions
                        </h3>
                        <div style={{ display: "flex", flexDirection: "column", gap: "0.75rem" }}>
                            {[
                                { label: "AI Syllabus Upload", icon: BookOpen, path: "/upload", color: "#6366f1" },
                                { label: "Generate Timetable", icon: CalendarDays, path: "/create-choice", color: "#10b981" },
                                { label: "Manage Teachers", icon: Users, path: "/generate/add-teachers", color: "#f59e0b" },
                            ].map(({ label, icon: Icon, path, color }) => (
                                <motion.button
                                    key={path}
                                    whileHover={{ x: 4 }}
                                    onClick={() => navigate(path)}
                                    style={{
                                        display: "flex", alignItems: "center", gap: "0.75rem",
                                        background: `${color}10`,
                                        border: `1px solid ${color}25`,
                                        borderRadius: 10,
                                        padding: "0.75rem 1rem",
                                        color: "white",
                                        cursor: "pointer",
                                        textAlign: "left",
                                        fontFamily: "Inter",
                                        fontSize: "0.875rem",
                                    }}
                                >
                                    <Icon size={16} color={color} />
                                    {label}
                                </motion.button>
                            ))}
                        </div>
                    </motion.div>

                    {/* Recent Timetables — spans 8 */}
                    <motion.div
                        initial={{ opacity: 0, y: 20 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ delay: 0.4 }}
                        className="glass"
                        style={{ gridColumn: "span 8", padding: "1.75rem" }}
                    >
                        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: "1.25rem" }}>
                            <h3 style={{ fontFamily: "Lexend", fontWeight: 700, color: "white", fontSize: "1rem" }}>
                                🗓 Recent Timetables
                            </h3>
                            {isLoading && <Loader2 size={18} color="#6366f1" style={{ animation: "spin 1s linear infinite" }} />}
                        </div>

                        {!isLoading && timetables.length === 0 && (
                            <div style={{ textAlign: "center", color: "#475569", padding: "2rem", fontSize: "0.9rem" }}>
                                No timetables yet. Create your first one!
                            </div>
                        )}

                        <div style={{ display: "flex", flexDirection: "column", gap: "0.75rem", maxHeight: 280, overflowY: "auto" }}>
                            {timetables.map((tt, i) => (
                                <motion.div
                                    key={tt._id}
                                    initial={{ opacity: 0, x: -20 }}
                                    animate={{ opacity: 1, x: 0 }}
                                    transition={{ delay: i * 0.05 }}
                                    style={{
                                        display: "flex", alignItems: "center", justifyContent: "space-between",
                                        background: "rgba(255,255,255,0.03)",
                                        border: "1px solid rgba(255,255,255,0.07)",
                                        borderRadius: 10,
                                        padding: "0.875rem 1rem",
                                        cursor: "pointer",
                                        transition: "border-color 0.2s",
                                    }}
                                    onClick={() => navigate(`/display/${tt._id}`)}
                                    whileHover={{ borderColor: "rgba(99,102,241,0.4)" }}
                                >
                                    <div style={{ display: "flex", alignItems: "center", gap: "0.75rem" }}>
                                        <div style={{
                                            width: 36, height: 36,
                                            background: "rgba(99,102,241,0.15)",
                                            borderRadius: 8,
                                            display: "flex", alignItems: "center", justifyContent: "center",
                                        }}>
                                            <CalendarDays size={16} color="#6366f1" />
                                        </div>
                                        <div>
                                            <div style={{ fontFamily: "Lexend", fontWeight: 600, color: "white", fontSize: "0.9rem" }}>
                                                {tt.title || `Timetable ${tt._id.slice(-6)}`}
                                            </div>
                                            <div style={{ color: "#475569", fontSize: "0.75rem" }}>
                                                {new Date(tt.createdAt).toLocaleDateString()} · {new Date(tt.createdAt).toLocaleTimeString()}
                                            </div>
                                        </div>
                                    </div>
                                    <motion.button
                                        whileHover={{ scale: 1.1 }}
                                        onClick={e => { e.stopPropagation(); handleDelete(tt._id); }}
                                        style={{ background: "none", border: "none", color: "#ef4444", cursor: "pointer", padding: "0.25rem" }}
                                    >
                                        {deletingId === tt._id
                                            ? <Loader2 size={16} style={{ animation: "spin 1s linear infinite" }} />
                                            : <Trash2 size={16} />
                                        }
                                    </motion.button>
                                </motion.div>
                            ))}
                        </div>
                    </motion.div>

                </div>
            </div>

            <style>{`
                @media (max-width: 900px) {
                    .container-fluid > div:last-child > div { grid-column: span 12 !important; }
                }
                @keyframes spin { to { transform: rotate(360deg); } }
            `}</style>
        </div>
    );
}

export default Dashboard;
