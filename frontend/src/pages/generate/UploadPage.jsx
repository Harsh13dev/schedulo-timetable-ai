import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import axios from 'axios';
import { Upload, Trash2, Plus, ArrowRight, Loader2, FileText, Scan } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import toast from 'react-hot-toast';
import { useAuth } from '../../context/AuthContext';

const BASE_URL = import.meta.env.VITE_API_BASE_URL || "http://localhost:8000";

const UploadPage = () => {
    const navigate = useNavigate();
    const { user } = useAuth();
    const [className, setClassName] = useState('');
    const [file, setFile] = useState(null);
    const [extractedData, setExtractedData] = useState([]);
    const [loading, setLoading] = useState(false);
    const [fileDetected, setFileDetected] = useState(false);

    const handleFileChange = (e) => {
        const f = e.target.files[0];
        setFile(f);
        setFileDetected(!!f);
    };

    const handleUpload = async () => {
        if (!file) { toast.error("Please select a PDF file"); return; }
        if (!className.trim()) { toast.error("Please enter a class name"); return; }
        setLoading(true);
        const formData = new FormData();
        formData.append('file', file);
        formData.append('class_name', className);
        try {
            const res = await axios.post(`${BASE_URL}/ai/extract-syllabus`, formData, {
                headers: { 'Content-Type': 'multipart/form-data' }
            });
            setExtractedData(res.data.subjects);
            toast.success("Syllabus extracted successfully!");
            setFileDetected(false);
        } catch (err) {
            toast.error(err?.response?.data?.detail || 'Extraction failed. Is the backend running?');
        } finally {
            setLoading(false);
        }
    };

    const handleDataChange = (index, field, value) => {
        const nd = [...extractedData];
        nd[index][field] = value;
        setExtractedData(nd);
    };

    const handleDeleteRow = (index) => {
        const nd = [...extractedData];
        nd.splice(index, 1);
        setExtractedData(nd);
    };

    const handleAddRow = () => {
        setExtractedData([...extractedData, { course_code: '', course_name: 'New Subject', L: 0, T: 0, P: 0 }]);
    };

    const handleContinue = async () => {
        if (extractedData.length === 0) { toast.error("No subjects to continue with."); return; }

        // Save edited data to DB before continuing
        if (user?.id) {
            try {
                const formattedSubjects = extractedData.map(s => {
                    const l = parseInt(s.L) || 0;
                    const t = parseInt(s.T) || 0;
                    const p = parseInt(s.P) || 0;
                    return {
                        course_code: s.course_code || "",
                        course_name: s.course_name || "",
                        class_name: className,
                        L: l,
                        T: t,
                        P: p,
                        total_hours: l + t + p
                    };
                });

                await axios.post(`${BASE_URL}/generate/syllabus`, {
                    userId: user.id,
                    class_name: className,
                    subjects: formattedSubjects
                });
                toast.success("Syllabus safely stored in database!");
            } catch (err) {
                console.error("Failed to save syllabus to DB", err);
                toast.error("Failed to save syllabus permanently, but continuing...", { duration: 3000 });
            }
        }

        // If successful or not, we continue with the complete data
        const subjectsForNextPage = extractedData.map(s => ({
            course_code: s.course_code || "",
            course_name: s.course_name || "",
            L: parseInt(s.L) || 0,
            T: parseInt(s.T) || 0,
            P: parseInt(s.P) || 0
        })).filter(s => s.course_name.trim());

        navigate("/generate", { state: { prefilledClasses: [className], prefilledSubjects: subjectsForNextPage } });
    };

    return (
        <div style={{ minHeight: "100vh", paddingTop: "90px", paddingBottom: "4rem" }}>
            <div className="container-fluid">
                <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }}>
                    <h2 style={{ fontFamily: "Lexend", fontWeight: 800, fontSize: "2rem", color: "white", marginBottom: "0.4rem" }}>
                        AI Syllabus <span className="gradient-text-indigo">Extraction</span>
                    </h2>
                    <p style={{ color: "#64748b", marginBottom: "2.5rem" }}>Upload your PDF syllabus and let AI extract subjects automatically.</p>
                </motion.div>

                <motion.div
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: 0.1 }}
                    className="glass-indigo"
                    style={{ padding: "2rem", marginBottom: "2rem" }}
                >
                    {/* Class Name */}
                    <div style={{ marginBottom: "1.5rem" }}>
                        <label style={{ display: "block", color: "#94a3b8", fontSize: "0.8rem", fontWeight: 600, marginBottom: "0.5rem", letterSpacing: "0.05em", textTransform: "uppercase" }}>
                            Class Name
                        </label>
                        <input
                            type="text"
                            className="input-glass"
                            placeholder="e.g. TE Computer"
                            value={className}
                            onChange={e => setClassName(e.target.value)}
                        />
                    </div>

                    {/* File Upload with Laser Scan */}
                    <div>
                        <label style={{ display: "block", color: "#94a3b8", fontSize: "0.8rem", fontWeight: 600, marginBottom: "0.5rem", letterSpacing: "0.05em", textTransform: "uppercase" }}>
                            PDF Syllabus
                        </label>

                        {/* Drop zone */}
                        <div style={{
                            position: "relative",
                            border: `2px dashed ${fileDetected ? "rgba(99,102,241,0.6)" : "rgba(255,255,255,0.12)"}`,
                            borderRadius: 14,
                            padding: "2.5rem",
                            textAlign: "center",
                            overflow: "hidden",
                            transition: "border-color 0.3s",
                            background: fileDetected ? "rgba(99,102,241,0.06)" : "rgba(255,255,255,0.02)",
                        }}>
                            {/* Laser scan line */}
                            <AnimatePresence>
                                {loading && (
                                    <motion.div
                                        key="laser"
                                        initial={{ top: "-5px", opacity: 0 }}
                                        animate={{ top: "110%", opacity: [0, 1, 1, 0] }}
                                        exit={{ opacity: 0 }}
                                        transition={{ duration: 1.5, repeat: Infinity, ease: "linear" }}
                                        style={{
                                            position: "absolute",
                                            left: 0, right: 0,
                                            height: 2,
                                            background: "linear-gradient(90deg, transparent, #6366f1, #10b981, transparent)",
                                            boxShadow: "0 0 12px rgba(99,102,241,0.8)",
                                            zIndex: 10,
                                        }}
                                    />
                                )}
                            </AnimatePresence>

                            <FileText size={36} color={fileDetected ? "#6366f1" : "#475569"} style={{ marginBottom: "1rem" }} />
                            <div style={{ color: fileDetected ? "#c7d2fe" : "#64748b", marginBottom: "1rem", fontSize: "0.9rem" }}>
                                {file ? (
                                    <span style={{ color: "#6ee7b7" }}>✓ {file.name}</span>
                                ) : (
                                    "Click to select a PDF file"
                                )}
                            </div>
                            <input
                                type="file"
                                accept=".pdf"
                                onChange={handleFileChange}
                                style={{
                                    position: "absolute", inset: 0,
                                    opacity: 0,
                                    cursor: "pointer",
                                    width: "100%", height: "100%",
                                }}
                            />
                        </div>

                        <motion.button
                            whileHover={{ scale: 1.02, y: -2 }}
                            whileTap={{ scale: 0.98 }}
                            onClick={handleUpload}
                            disabled={loading || !file}
                            className="btn-primary-glass"
                            style={{
                                marginTop: "1.25rem", width: "100%",
                                display: "flex", alignItems: "center", justifyContent: "center", gap: "0.5rem",
                                padding: "0.9rem",
                                opacity: (!file) ? 0.5 : 1,
                                cursor: (!file) ? "not-allowed" : "pointer",
                            }}
                        >
                            {loading
                                ? <><Loader2 size={18} style={{ animation: "spin 1s linear infinite" }} /> Extracting with AI...</>
                                : <><Scan size={18} /> Extract Syllabus</>
                            }
                        </motion.button>
                    </div>
                </motion.div>

                {/* Extracted Table */}
                <AnimatePresence>
                    {extractedData.length > 0 && (
                        <motion.div
                            initial={{ opacity: 0, y: 30 }}
                            animate={{ opacity: 1, y: 0 }}
                            exit={{ opacity: 0 }}
                            className="glass"
                            style={{ padding: "2rem" }}
                        >
                            <h3 style={{ fontFamily: "Lexend", fontWeight: 700, color: "white", marginBottom: "1.5rem" }}>
                                Extracted Subjects ({extractedData.length})
                            </h3>
                            <div style={{ overflowX: "auto" }}>
                                <table style={{ width: "100%", borderCollapse: "collapse", color: "white" }}>
                                    <thead>
                                        <tr style={{ borderBottom: "1px solid rgba(99,102,241,0.2)" }}>
                                            {["Code", "Subject Name", "L", "T", "P", ""].map(h => (
                                                <th key={h} style={{ padding: "0.75rem 0.5rem", textAlign: "left", color: "#94a3b8", fontSize: "0.8rem", fontWeight: 600, letterSpacing: "0.05em", textTransform: "uppercase" }}>{h}</th>
                                            ))}
                                        </tr>
                                    </thead>
                                    <tbody>
                                        {extractedData.map((row, idx) => (
                                            <tr key={idx} style={{ borderBottom: "1px solid rgba(255,255,255,0.04)" }}>
                                                {["course_code", "course_name"].map(f => (
                                                    <td key={f} style={{ padding: "0.5rem" }}>
                                                        <input className="input-glass" value={row[f]} onChange={e => handleDataChange(idx, f, e.target.value)} style={{ minWidth: f === "course_name" ? 200 : 90 }} />
                                                    </td>
                                                ))}
                                                {["L", "T", "P"].map(f => (
                                                    <td key={f} style={{ padding: "0.5rem" }}>
                                                        <input type="number" className="input-glass" value={row[f]} onChange={e => handleDataChange(idx, f, parseInt(e.target.value) || 0)} style={{ width: 65 }} />
                                                    </td>
                                                ))}
                                                <td style={{ padding: "0.5rem" }}>
                                                    <button onClick={() => handleDeleteRow(idx)} style={{ background: "none", border: "none", color: "#ef4444", cursor: "pointer" }}>
                                                        <Trash2 size={16} />
                                                    </button>
                                                </td>
                                            </tr>
                                        ))}
                                    </tbody>
                                </table>
                            </div>

                            <div style={{ display: "flex", gap: "1rem", marginTop: "1.5rem", flexWrap: "wrap" }}>
                                <motion.button whileHover={{ scale: 1.02 }} onClick={handleAddRow}
                                    className="btn-ghost-glass"
                                    style={{ display: "flex", alignItems: "center", gap: "0.5rem", padding: "0.7rem 1.5rem" }}>
                                    <Plus size={16} /> Add Row
                                </motion.button>

                                <motion.button whileHover={{ scale: 1.02, y: -2 }} onClick={handleContinue}
                                    className="btn-primary-glass"
                                    style={{ display: "flex", alignItems: "center", gap: "0.5rem", padding: "0.7rem 1.75rem" }}>
                                    Continue to Generate <ArrowRight size={16} />
                                </motion.button>
                            </div>
                        </motion.div>
                    )}
                </AnimatePresence>
            </div>

            <style>{`@keyframes spin { to { transform: rotate(360deg); } }`}</style>
        </div>
    );
};

export default UploadPage;
