import { useRef, lazy, Suspense } from "react";
import { useNavigate } from "react-router-dom";
import { motion } from "framer-motion";
import {
    CalendarDays, Zap, Users, BookOpen, Shield,
    ArrowRight, Star, CheckCircle, Clock, Download, Sparkles
} from "lucide-react";
import { useAuth } from "../../context/AuthContext";

const CalendarCube = lazy(() => import("../../components/CalendarCube"));

/* ── helpers ─────────────────────────────────────────── */
const fadeUp = (delay = 0) => ({
    initial: { opacity: 0, y: 40 },
    whileInView: { opacity: 1, y: 0 },
    viewport: { once: true },
    transition: { duration: 0.6, delay, ease: "easeOut" },
});

/* ── data ─────────────────────────────────────────────── */
const stats = [
    { value: "100%", label: "Conflict-Free Results" },
    { value: "3×", label: "Faster Than Manual" },
    { value: "AI", label: "Syllabus Extraction" },
    { value: "4", label: "Export Formats" },
];

const paths = [
    {
        icon: BookOpen, color: "#6366f1",
        title: "From Syllabus PDF",
        desc: "Upload your college PDF — our AI extracts courses, credit hours, and subject codes instantly. No manual entry.",
        cta: "Try Extraction",
        href: "/upload",
    },
    {
        icon: Zap, color: "#10b981",
        title: "Scratch Generator",
        desc: "Define your classes, teachers, and periods from scratch. Our constraint solver produces a perfect schedule.",
        cta: "Start Now",
        href: "/create-choice",
        featured: true,
    },
    {
        icon: CalendarDays, color: "#f59e0b",
        title: "From Saved Templates",
        desc: "Reload a previous timetable, adjust a few settings, and regenerate in seconds — your baseline, evolved.",
        cta: "Open Dashboard",
        href: "/dashboard",
    },
];

const steps = [
    { num: "01", icon: BookOpen, label: "Upload Syllabus", desc: "Drop your PDF or enter subjects manually." },
    { num: "02", icon: Users, label: "Add Teachers", desc: "Assign faculty, subjects, and workloads." },
    { num: "03", icon: Zap, label: "AI Generates", desc: "Constraint solver builds a conflict-free schedule." },
    { num: "04", icon: Download, label: "Export & Share", desc: "Download PDF or Excel. Done." },
];

const testimonials = [
    {
        star: 5,
        text: "Generated a full-semester schedule for 6 classes in under 2 minutes. No conflicts at all — completely replaced our 3-day manual process.",
        name: "H.O.D, Computer Dept.",
        role: "Engineering College"
    },
    {
        star: 5,
        text: "The AI syllabus extraction is incredible. Uploaded our SPPU PDF and it pulled out every subject with the right credits automatically.",
        name: "Exam Controller",
        role: "University Office"
    },
    {
        star: 5,
        text: "Finally a tool that understands lab slots and practical batches. The timetable is perfect on the first try every time.",
        name: "Lab Coordinator",
        role: "Electronics Dept."
    },
];

/* ── sub-components ──────────────────────────────────── */

function StatBar() {
    return (
        <section style={{
            background: "#f8f7f2",
            borderTop: "1px solid #e5e5e5",
            borderBottom: "1px solid #e5e5e5",
            padding: "2rem 0",
        }}>
            <div className="container-fluid">
                <div style={{
                    display: "grid",
                    gridTemplateColumns: "repeat(4, 1fr)",
                    gap: "1rem",
                    textAlign: "center",
                }}>
                    {stats.map((s, i) => (
                        <motion.div key={i} {...fadeUp(i * 0.08)}>
                            <div style={{
                                fontFamily: "Lexend",
                                fontWeight: 800,
                                fontSize: "clamp(1.8rem, 3vw, 2.4rem)",
                                background: "linear-gradient(135deg, #6366f1, #10b981)",
                                WebkitBackgroundClip: "text",
                                WebkitTextFillColor: "transparent",
                                backgroundClip: "text",
                            }}>{s.value}</div>
                            <div style={{ color: "#6b7280", fontSize: "0.82rem", fontWeight: 500, marginTop: "0.25rem" }}>{s.label}</div>
                        </motion.div>
                    ))}
                </div>
            </div>
        </section>
    );
}

function PathCard({ path, index }) {
    const navigate = useNavigate();
    const { isSignedIn } = useAuth();
    const Icon = path.icon;

    const handleClick = () => {
        if (!isSignedIn) {
            navigate("/login");
        } else {
            navigate(path.href);
        }
    };

    return (
        <motion.div
            {...fadeUp(index * 0.1)}
            onClick={handleClick}
            style={{
                background: path.featured ? "linear-gradient(135deg, #1e1b4b 0%, #312e81 100%)" : "white",
                border: path.featured ? "1px solid rgba(99,102,241,0.4)" : "1px solid #e5e7eb",
                borderRadius: 20,
                padding: "2rem",
                cursor: "pointer",
                position: "relative",
                overflow: "hidden",
                boxShadow: path.featured ? "0 20px 60px rgba(99,102,241,0.3)" : "0 4px 20px rgba(0,0,0,0.06)",
                transition: "transform 0.3s, box-shadow 0.3s",
            }}
            whileHover={{ y: -6, boxShadow: path.featured ? "0 30px 80px rgba(99,102,241,0.4)" : "0 12px 40px rgba(0,0,0,0.12)" }}
        >
            {path.featured && (
                <div style={{
                    position: "absolute", top: 16, right: 16,
                    background: "#6366f1", color: "white",
                    fontSize: "0.7rem", fontFamily: "Lexend", fontWeight: 700,
                    padding: "0.25rem 0.75rem", borderRadius: 100,
                    letterSpacing: "0.05em", textTransform: "uppercase",
                }}>Most Popular</div>
            )}
            <div style={{
                width: 52, height: 52,
                background: `${path.color}20`,
                border: `1px solid ${path.color}40`,
                borderRadius: 14, display: "flex",
                alignItems: "center", justifyContent: "center",
                marginBottom: "1.25rem",
            }}>
                <Icon size={24} color={path.color} />
            </div>
            <h3 style={{
                fontFamily: "Lexend", fontWeight: 700, fontSize: "1.15rem",
                color: path.featured ? "white" : "#111827",
                marginBottom: "0.75rem",
            }}>{path.title}</h3>
            <p style={{
                color: path.featured ? "rgba(199,210,254,0.8)" : "#6b7280",
                fontSize: "0.88rem", lineHeight: 1.65, marginBottom: "1.5rem",
            }}>{path.desc}</p>
            <span style={{
                color: path.color, fontFamily: "Lexend", fontWeight: 600,
                fontSize: "0.9rem", display: "flex", alignItems: "center", gap: "0.4rem",
            }}>
                {path.cta} <ArrowRight size={16} />
            </span>
        </motion.div>
    );
}

function StepCard({ step, index }) {
    const Icon = step.icon;
    return (
        <motion.div {...fadeUp(index * 0.1)} style={{ textAlign: "center" }}>
            <div style={{
                width: 64, height: 64,
                background: "linear-gradient(135deg, rgba(99,102,241,0.2), rgba(16,185,129,0.2))",
                border: "1px solid rgba(99,102,241,0.3)",
                borderRadius: "50%",
                display: "flex", alignItems: "center", justifyContent: "center",
                margin: "0 auto 1rem",
            }}>
                <Icon size={26} color="#818cf8" />
            </div>
            <div style={{
                fontFamily: "Lexend", fontWeight: 800, fontSize: "1rem",
                color: "#6366f1", letterSpacing: "0.12em", textTransform: "uppercase",
                marginBottom: "0.5rem",
            }}>{step.num}</div>
            <h4 style={{ fontFamily: "Lexend", fontWeight: 700, color: "white", fontSize: "1rem", marginBottom: "0.5rem" }}>
                {step.label}
            </h4>
            <p style={{ color: "#94a3b8", fontSize: "0.85rem", lineHeight: 1.6 }}>{step.desc}</p>
        </motion.div>
    );
}

function TestimonialCard({ t, index }) {
    return (
        <motion.div
            {...fadeUp(index * 0.1)}
            style={{
                background: "white",
                border: "1px solid #e5e7eb",
                borderRadius: 16,
                padding: "1.75rem",
                boxShadow: "0 4px 20px rgba(0,0,0,0.05)",
            }}
        >
            <div style={{ display: "flex", gap: "0.25rem", marginBottom: "1rem" }}>
                {[...Array(t.star)].map((_, i) => <Star key={i} size={16} color="#f59e0b" fill="#f59e0b" />)}
            </div>
            <p style={{ color: "#374151", fontSize: "0.9rem", lineHeight: 1.7, marginBottom: "1.25rem", fontStyle: "italic" }}>
                "{t.text}"
            </p>
            <div style={{ display: "flex", alignItems: "center", gap: "0.75rem" }}>
                <div style={{
                    width: 40, height: 40, borderRadius: "50%",
                    background: "linear-gradient(135deg, #6366f1, #10b981)",
                    display: "flex", alignItems: "center", justifyContent: "center",
                    color: "white", fontFamily: "Lexend", fontWeight: 700, fontSize: "1rem",
                }}>{t.name[0]}</div>
                <div>
                    <div style={{ fontFamily: "Lexend", fontWeight: 700, color: "#111827", fontSize: "0.9rem" }}>{t.name}</div>
                    <div style={{ color: "#9ca3af", fontSize: "0.78rem" }}>{t.role}</div>
                </div>
            </div>
        </motion.div>
    );
}

/* ── main page ───────────────────────────────────────── */
function HomePage() {
    const navigate = useNavigate();
    const { isSignedIn } = useAuth();
    const mouseRef = useRef({ x: 0, y: 0 });

    const handleMouseMove = (e) => {
        mouseRef.current = {
            x: (e.clientX / window.innerWidth - 0.5) * 2,
            y: (e.clientY / window.innerHeight - 0.5) * 2,
        };
    };

    return (
        <div onMouseMove={handleMouseMove}>

            {/* ══════════════════════════════════════
          1. HERO — deep dark, floating shapes
      ══════════════════════════════════════ */}
            <section style={{
                minHeight: "100vh",
                display: "flex",
                alignItems: "center",
                paddingTop: "80px",
                paddingBottom: "4rem",
                position: "relative",
                overflow: "hidden",
            }}>
                {/* Floating blobs */}
                <div style={{ position: "absolute", top: "8%", right: "5%", width: 90, height: 90, borderRadius: "50%", background: "radial-gradient(circle, #d4af6060, transparent)", animation: "floatOrb 9s ease-in-out infinite" }} />
                <div style={{ position: "absolute", top: "25%", right: "18%", width: 55, height: 55, borderRadius: "30%", background: "rgba(99,102,241,0.35)", animation: "floatOrb 12s ease-in-out infinite reverse", boxShadow: "0 0 30px rgba(99,102,241,0.4)" }} />
                <div style={{ position: "absolute", bottom: "20%", right: "8%", width: 70, height: 70, borderRadius: "40%", background: "rgba(16,185,129,0.2)", animation: "floatOrb 10s ease-in-out infinite 2s" }} />
                <div style={{ position: "absolute", top: "45%", left: "3%", width: 40, height: 40, borderRadius: "50%", background: "rgba(251,113,133,0.2)", animation: "floatOrb 14s ease-in-out infinite 1s" }} />

                <div className="container-fluid" style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "3rem", alignItems: "center", position: "relative", zIndex: 1 }}>

                    {/* Left: copy */}
                    <div>
                        {/* Badge */}
                        <motion.div
                            initial={{ opacity: 0, y: 16 }}
                            animate={{ opacity: 1, y: 0 }}
                            transition={{ duration: 0.5 }}
                            style={{
                                display: "inline-flex", alignItems: "center", gap: "0.5rem",
                                background: "rgba(99,102,241,0.12)",
                                border: "1px solid rgba(99,102,241,0.3)",
                                borderRadius: 100, padding: "0.35rem 1rem",
                                marginBottom: "1.75rem",
                            }}
                        >
                            <Zap size={13} color="#818cf8" />
                            <span style={{ color: "#818cf8", fontSize: "0.78rem", fontFamily: "Lexend", fontWeight: 600, letterSpacing: "0.04em" }}>
                                AI-Powered Timetable Generator
                            </span>
                        </motion.div>

                        {/* Heading */}
                        <motion.h1
                            initial={{ opacity: 0, y: 30 }}
                            animate={{ opacity: 1, y: 0 }}
                            transition={{ duration: 0.7, delay: 0.1 }}
                            style={{
                                fontFamily: "Lexend", fontWeight: 900,
                                fontSize: "clamp(2.6rem, 5.5vw, 4.5rem)",
                                lineHeight: 1.08, color: "white",
                                marginBottom: "1.5rem",
                            }}
                        >
                            Where Smart <br />
                            <span style={{
                                background: "linear-gradient(135deg, #d4b483 0%, #f0c97f 50%, #d4af60 100%)",
                                WebkitBackgroundClip: "text", WebkitTextFillColor: "transparent", backgroundClip: "text",
                            }}>Scheduling</span>
                            <br />Begins
                        </motion.h1>

                        {/* Sub */}
                        <motion.p
                            initial={{ opacity: 0, y: 20 }}
                            animate={{ opacity: 1, y: 0 }}
                            transition={{ duration: 0.6, delay: 0.2 }}
                            style={{ color: "#94a3b8", fontSize: "1.05rem", lineHeight: 1.75, marginBottom: "2.5rem", maxWidth: 460 }}
                        >
                            Generate conflict-free class timetables across all departments.
                            Feed in your syllabus PDF — our AI handles the rest.
                        </motion.p>

                        {/* CTAs */}
                        <motion.div
                            initial={{ opacity: 0, y: 16 }}
                            animate={{ opacity: 1, y: 0 }}
                            transition={{ duration: 0.5, delay: 0.3 }}
                            style={{ display: "flex", gap: "1rem", flexWrap: "wrap", alignItems: "center" }}
                        >
                            {/* Primary CTA — label changes based on auth */}
                            <motion.button
                                whileHover={{ scale: 1.04, y: -3 }}
                                whileTap={{ scale: 0.97 }}
                                onClick={() => navigate(isSignedIn ? "/create-choice" : "/signup")}
                                style={{
                                    background: "linear-gradient(135deg, #d4af60, #f0c97f)",
                                    border: "none", color: "#1a1200",
                                    fontFamily: "Lexend", fontWeight: 700, fontSize: "0.95rem",
                                    padding: "0.85rem 2rem", borderRadius: 12,
                                    cursor: "pointer", display: "flex", alignItems: "center", gap: "0.5rem",
                                    boxShadow: "0 8px 30px rgba(212,175,96,0.4)",
                                }}
                            >
                                {isSignedIn ? "Generate Timetable" : "Get Started Free"} <ArrowRight size={17} />
                            </motion.button>

                            {/* Dashboard button — only when signed in */}
                            {isSignedIn && (
                                <motion.button
                                    whileHover={{ scale: 1.03, y: -2 }}
                                    onClick={() => navigate("/dashboard")}
                                    style={{
                                        background: "rgba(255,255,255,0.06)",
                                        border: "1px solid rgba(255,255,255,0.18)",
                                        color: "white", fontFamily: "Lexend", fontWeight: 500,
                                        fontSize: "0.95rem", padding: "0.85rem 1.75rem",
                                        borderRadius: 12, cursor: "pointer",
                                    }}
                                >
                                    View Dashboard
                                </motion.button>
                            )}
                        </motion.div>

                        {/* Feature pills */}
                        <motion.div
                            initial={{ opacity: 0 }}
                            animate={{ opacity: 1 }}
                            transition={{ delay: 0.55 }}
                            style={{ display: "flex", gap: "1rem", marginTop: "2.5rem", flexWrap: "wrap" }}
                        >
                            {["Zero Conflicts", "Batch Scheduling", "PDF Export", "Multi-Department"].map((f, i) => (
                                <div key={i} style={{
                                    display: "flex", alignItems: "center", gap: "0.4rem",
                                    color: "#64748b", fontSize: "0.8rem",
                                }}>
                                    <CheckCircle size={14} color="#10b981" /> {f}
                                </div>
                            ))}
                        </motion.div>
                    </div>

                    {/* Right: 3D Cube */}
                    <motion.div
                        initial={{ opacity: 0, scale: 0.8 }}
                        animate={{ opacity: 1, scale: 1 }}
                        transition={{ duration: 1, delay: 0.3, ease: "easeOut" }}
                        style={{ display: "flex", justifyContent: "center" }}
                    >
                        <Suspense fallback={
                            <div style={{
                                width: 300, height: 300, borderRadius: "50%",
                                background: "radial-gradient(circle, rgba(99,102,241,0.15) 0%, transparent 70%)",
                                display: "flex", alignItems: "center", justifyContent: "center",
                                border: "2px solid rgba(99,102,241,0.2)",
                            }}>
                                <CalendarDays size={80} color="#6366f1" />
                            </div>
                        }>
                            <CalendarCube mouseRef={mouseRef} />
                        </Suspense>
                    </motion.div>
                </div>

                {/* Scroll hint */}
                <div style={{
                    position: "absolute", bottom: 32, left: "50%", transform: "translateX(-50%)",
                    display: "flex", flexDirection: "column", alignItems: "center", gap: "0.4rem",
                    animation: "floatOrb 2s ease-in-out infinite",
                }}>
                    <div style={{ width: 1, height: 40, background: "linear-gradient(to bottom, rgba(99,102,241,0.5), transparent)" }} />
                </div>
            </section>

            {/* ══════════════════════════════════════
          2. STATS BAR — cream/light
      ══════════════════════════════════════ */}
            <StatBar />

            {/* ══════════════════════════════════════
          3. THREE PATHS — light section
      ══════════════════════════════════════ */}
            <section style={{ background: "#f8f7f2", padding: "6rem 0" }}>
                <div className="container-fluid">
                    <motion.div {...fadeUp()} style={{ textAlign: "center", marginBottom: "3.5rem" }}>
                        <div style={{
                            display: "inline-flex", alignItems: "center", gap: "0.5rem",
                            background: "rgba(99,102,241,0.08)",
                            border: "1px solid rgba(99,102,241,0.2)",
                            borderRadius: 100, padding: "0.3rem 1rem",
                            marginBottom: "1rem",
                            color: "#6366f1", fontSize: "0.78rem",
                            fontFamily: "Lexend", fontWeight: 600, letterSpacing: "0.05em",
                        }}>WORKFLOWS</div>
                        <h2 style={{
                            fontFamily: "Lexend", fontWeight: 900,
                            fontSize: "clamp(2rem, 4vw, 3rem)", color: "#111827",
                            marginBottom: "0.75rem",
                        }}>
                            One Platform. Three Paths.
                        </h2>
                        <p style={{ color: "#6b7280", fontSize: "1rem", maxWidth: 480, margin: "0 auto", lineHeight: 1.7 }}>
                            Whether you're starting fresh or enhancing existing schedules, we have the right workflow for you.
                        </p>
                    </motion.div>

                    <div style={{ display: "grid", gridTemplateColumns: "repeat(3, 1fr)", gap: "1.5rem" }}>
                        {paths.map((p, i) => <PathCard key={i} path={p} index={i} />)}
                    </div>
                </div>
            </section>

            {/* ══════════════════════════════════════
          4. HOW IT WORKS — dark
      ══════════════════════════════════════ */}
            <section style={{ background: "#0d0b1e", padding: "6rem 0" }}>
                <div className="container-fluid">
                    <motion.div {...fadeUp()} style={{ textAlign: "center", marginBottom: "4rem" }}>
                        <div style={{
                            display: "inline-flex", alignItems: "center", gap: "0.5rem",
                            background: "rgba(16,185,129,0.1)",
                            border: "1px solid rgba(16,185,129,0.25)",
                            borderRadius: 100, padding: "0.3rem 1rem",
                            marginBottom: "1rem",
                            color: "#10b981", fontSize: "0.78rem",
                            fontFamily: "Lexend", fontWeight: 600, letterSpacing: "0.05em",
                        }}>HOW IT WORKS</div>
                        <h2 style={{
                            fontFamily: "Lexend", fontWeight: 900,
                            fontSize: "clamp(2rem, 4vw, 3rem)", color: "white", marginBottom: "0.75rem",
                        }}>
                            Simple. <span style={{ color: "#818cf8" }}>Powerful.</span> Seamless.
                        </h2>
                        <p style={{ color: "#64748b", fontSize: "1rem", maxWidth: 440, margin: "0 auto" }}>
                            Four steps to a perfectly balanced, AI-optimised timetable.
                        </p>
                    </motion.div>

                    <div style={{ display: "grid", gridTemplateColumns: "repeat(4, 1fr)", gap: "2rem" }}>
                        {steps.map((s, i) => <StepCard key={i} step={s} index={i} />)}
                    </div>
                </div>
            </section>

            {/* ══════════════════════════════════════
          5. TESTIMONIALS — light
      ══════════════════════════════════════ */}
            <section style={{ background: "#f8f7f2", padding: "6rem 0" }}>
                <div className="container-fluid">
                    <motion.div {...fadeUp()} style={{ textAlign: "center", marginBottom: "3.5rem" }}>
                        <div style={{
                            display: "inline-flex", alignItems: "center", gap: "0.5rem",
                            background: "rgba(251,113,133,0.08)",
                            border: "1px solid rgba(251,113,133,0.2)",
                            borderRadius: 100, padding: "0.3rem 1rem",
                            marginBottom: "1rem",
                            color: "#fb7185", fontSize: "0.78rem",
                            fontFamily: "Lexend", fontWeight: 600, letterSpacing: "0.05em",
                        }}>TESTIMONIALS</div>
                        <h2 style={{
                            fontFamily: "Lexend", fontWeight: 900,
                            fontSize: "clamp(2rem, 4vw, 3rem)", color: "#111827",
                        }}>
                            Real Experiences
                        </h2>
                    </motion.div>

                    <div style={{ display: "grid", gridTemplateColumns: "repeat(3, 1fr)", gap: "1.5rem" }}>
                        {testimonials.map((t, i) => <TestimonialCard key={i} t={t} index={i} />)}
                    </div>
                </div>
            </section>

            {/* ══════════════════════════════════════
          6. CTA BANNER — dark indigo
      ══════════════════════════════════════ */}
            <section style={{
                background: "linear-gradient(135deg, #0f0e1f 0%, #1e1b4b 50%, #0f0e1f 100%)",
                padding: "6rem 0", textAlign: "center",
                position: "relative", overflow: "hidden",
            }}>
                {/* bg orbs */}
                <div style={{ position: "absolute", width: 400, height: 400, background: "radial-gradient(circle, rgba(99,102,241,0.15) 0%, transparent 70%)", top: -100, left: -100, borderRadius: "50%", pointerEvents: "none" }} />
                <div style={{ position: "absolute", width: 300, height: 300, background: "radial-gradient(circle, rgba(16,185,129,0.1) 0%, transparent 70%)", bottom: -80, right: -60, borderRadius: "50%", pointerEvents: "none" }} />

                <div className="container-fluid" style={{ position: "relative", zIndex: 1 }}>
                    <motion.div {...fadeUp()}>
                        <h2 style={{
                            fontFamily: "Lexend", fontWeight: 900, color: "white",
                            fontSize: "clamp(2rem, 4vw, 3.2rem)", marginBottom: "1rem",
                        }}>
                            Ready to automate your scheduling?
                        </h2>
                        <p style={{ color: "#64748b", fontSize: "1rem", marginBottom: "2.5rem", maxWidth: 440, margin: "0 auto 2.5rem" }}>
                            Join institutions already saving hours every semester with AI-powered timetabling.
                        </p>
                        <motion.button
                            whileHover={{ scale: 1.05, y: -4 }}
                            whileTap={{ scale: 0.97 }}
                            onClick={() => navigate(isSignedIn ? "/create-choice" : "/signup")}
                            style={{
                                background: "linear-gradient(135deg, #d4af60, #f0c97f)",
                                border: "none", color: "#1a1200",
                                fontFamily: "Lexend", fontWeight: 700, fontSize: "1rem",
                                padding: "1rem 2.5rem", borderRadius: 14,
                                cursor: "pointer", display: "inline-flex", alignItems: "center", gap: "0.6rem",
                                boxShadow: "0 8px 40px rgba(212,175,96,0.4)",
                            }}
                        >
                            {isSignedIn ? "Create Timetable" : "Get Started Free"} <ArrowRight size={18} />
                        </motion.button>
                    </motion.div>
                </div>
            </section>

            {/* ══════════════════════════════════════
          7. FOOTER — dark
      ══════════════════════════════════════ */}
            <footer style={{ background: "#080714", padding: "3.5rem 0 2rem", borderTop: "1px solid rgba(255,255,255,0.06)" }}>
                <div className="container-fluid">
                    <div style={{ display: "grid", gridTemplateColumns: "2fr 1fr 1fr 1fr", gap: "2rem", marginBottom: "3rem" }}>
                        {/* Brand */}
                        <div>
                            <div style={{ display: "flex", alignItems: "center", gap: "0.6rem", marginBottom: "1rem" }}>
                                <div style={{
                                    width: 38, height: 38,
                                    background: "linear-gradient(135deg, #f43f5e 0%, #8b5cf6 50%, #3b82f6 100%)",
                                    borderRadius: 12, display: "flex", alignItems: "center", justifyContent: "center",
                                    boxShadow: "0 4px 15px rgba(139, 92, 246, 0.4)",
                                    border: "1px solid rgba(255, 255, 255, 0.1)"
                                }}>
                                    <Sparkles size={20} color="white" strokeWidth={2.5} />
                                </div>
                                <span style={{
                                    fontFamily: "Lexend", fontWeight: 800, fontSize: "1.2rem", letterSpacing: "-0.03em", display: "flex", alignItems: "center", gap: "4px", color: "white"
                                }}>
                                    TimeTable
                                    <span style={{
                                        background: "linear-gradient(135deg, #f43f5e 0%, #8b5cf6 100%)",
                                        WebkitBackgroundClip: "text",
                                        WebkitTextFillColor: "transparent",
                                        backgroundClip: "text",
                                    }}>
                                        AI
                                    </span>
                                </span>
                            </div>
                            <p style={{ color: "#475569", fontSize: "0.85rem", lineHeight: 1.7, maxWidth: 240 }}>
                                Intelligent timetable generation for colleges and universities. Conflict-free, every time.
                            </p>
                        </div>

                        {/* Links */}
                        {[
                            { title: "Product", links: ["Dashboard", "Generator", "AI Extraction", "Export"] },
                            { title: "Help", links: ["Documentation", "API", "Status", "Support"] },
                            { title: "Company", links: ["About", "Blog", "Careers", "Contact"] },
                        ].map((col) => (
                            <div key={col.title}>
                                <div style={{ fontFamily: "Lexend", fontWeight: 700, color: "white", fontSize: "0.85rem", marginBottom: "1rem", letterSpacing: "0.04em" }}>
                                    {col.title}
                                </div>
                                <div style={{ display: "flex", flexDirection: "column", gap: "0.6rem" }}>
                                    {col.links.map(l => (
                                        <span key={l} style={{ color: "#475569", fontSize: "0.82rem", cursor: "pointer", transition: "color 0.2s" }}
                                            onMouseEnter={e => e.target.style.color = "#94a3b8"}
                                            onMouseLeave={e => e.target.style.color = "#475569"}
                                        >{l}</span>
                                    ))}
                                </div>
                            </div>
                        ))}
                    </div>

                    {/* Bottom bar */}
                    <div style={{ borderTop: "1px solid rgba(255,255,255,0.06)", paddingTop: "1.5rem", display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: "0.75rem" }}>
                        <p style={{ color: "#334155", fontSize: "0.78rem" }}>© 2026 TimeTable AI · All rights reserved</p>
                        <p style={{ color: "#334155", fontSize: "0.78rem" }}>Built by Harsh Chauhan</p>
                    </div>
                </div>
            </footer>

            {/* Responsive overrides */}
            <style>{`
        @media (max-width: 960px) {
          .container-fluid > .hero-grid { grid-template-columns: 1fr !important; }
        }
        @media (max-width: 768px) {
          section > .container-fluid > div[style*="grid-template-columns: repeat(3"] { grid-template-columns: 1fr !important; }
          section > .container-fluid > div[style*="grid-template-columns: repeat(4"] { grid-template-columns: repeat(2, 1fr) !important; }
          section > .container-fluid > div[style*="grid-template-columns: 2fr"] { grid-template-columns: 1fr 1fr !important; }
          section > .container-fluid > div[style*="grid-template-columns: repeat(4, 1fr)"] { grid-template-columns: repeat(2, 1fr) !important; }
        }
      `}</style>
        </div>
    );
}

export default HomePage;
