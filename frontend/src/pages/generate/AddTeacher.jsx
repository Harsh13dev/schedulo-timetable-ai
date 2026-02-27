import { useState, useEffect } from "react";
import { Plus, Loader2, X, Save, AlertTriangle, RefreshCw, Trash2, UserPlus, Info, BookOpen, Clock, Users } from "lucide-react";
import { useLocation, useNavigate } from "react-router";
import { useAuth } from "../../context/AuthContext";
import TimetableDisplay from "./TimetableDisplay";
import toast from "react-hot-toast";

function AddTeacher() {
    const navigate = useNavigate();
    const { state } = useLocation();
    const location = useLocation();
    const [error, setError] = useState("");
    const [errorDetails, setErrorDetails] = useState(null);

    const { user } = useAuth(); // Get actual logged-in user

    // Data from previous step
    const {
        classes = [],
        subjects = [],
        workingDays,
        periods,
        title,
        teacherData,
        timetableId,
        batches,
    } = state || {};

    // State for Teachers List
    const [teachersList, setTeachersList] = useState([]);
    const [newTeacherName, setNewTeacherName] = useState("");

    // State for Assignments
    const [assignments, setAssignments] = useState([]);
    const [selectedClass, setSelectedClass] = useState("");
    const [selectedSubject, setSelectedSubject] = useState("");
    const [selectedTeacher, setSelectedTeacher] = useState("");
    const [numPeriods, setNumPeriods] = useState("");

    const [loading, setLoading] = useState(false);
    const [timetableData, setTimetableData] = useState(null);
    const [savedTeachersData, setSavedTeachersData] = useState(null);

    // Initialize from existing data if available
    useEffect(() => {
        window.scrollTo(0, 0);
        if (teacherData && teacherData.length > 0) {
            // Reconstruct state from existing teacherData
            const tList = teacherData.map(t => t.name);
            setTeachersList(tList);

            const newAssignments = [];
            teacherData.forEach(t => {
                if (t.periods) {
                    t.periods.forEach(p => {
                        newAssignments.push({
                            class_name: p.class_name,
                            subject: p.subject,
                            teacher_name: t.name,
                            noOfPeriods: p.noOfPeriods
                        });
                    });
                }
            });
            setAssignments(newAssignments);
        }
    }, [teacherData]);

    // --- Teacher Management ---
    const handleAddTeacher = () => {
        if (!newTeacherName.trim()) {
            toast.error("Please enter a teacher name");
            return;
        }
        if (teachersList.includes(newTeacherName.trim())) {
            toast.error("Teacher already exists");
            return;
        }
        setTeachersList([...teachersList, newTeacherName.trim()]);
        setNewTeacherName("");
    };

    const handleDeleteTeacher = (name) => {
        setTeachersList(teachersList.filter(t => t !== name));
        // Also remove assignments for this teacher
        setAssignments(assignments.filter(a => a.teacher_name !== name));
    };

    // --- Assignment Management ---
    const handleAddAssignment = () => {
        if (!selectedClass || !selectedSubject || !selectedTeacher || !numPeriods) {
            toast.error("Please fill all assignment fields");
            return;
        }

        const newAssignment = {
            class_name: selectedClass,
            subject: selectedSubject,
            teacher_name: selectedTeacher,
            noOfPeriods: parseInt(numPeriods)
        };

        setAssignments([...assignments, newAssignment]);
        // Reset fields (optional, maybe keep class/teacher for rapid entry)
        setNumPeriods("");
    };

    const handleDeleteAssignment = (index) => {
        const newAssignments = [...assignments];
        newAssignments.splice(index, 1);
        setAssignments(newAssignments);
    };

    // --- Generation ---
    const generateTimetable = async () => {
        setLoading(true);
        setError("");
        setErrorDetails(null);

        try {
            if (teachersList.length === 0) throw new Error("Please add at least one teacher");
            if (assignments.length === 0) throw new Error("Please add at least one assignment");

            // Transform data to backend structure
            // Backend expects: teachers: [{ name, subjects, mainSubject, periods: [{class_name, subject, noOfPeriods}] }]

            const teachersPayload = teachersList.map(name => {
                // Find assignments for this teacher
                const teacherAssignments = assignments.filter(a => a.teacher_name === name);

                // Derive subjects list
                const teacherSubjects = [...new Set(teacherAssignments.map(a => a.subject))];

                // Derive mainSubject (just pick the first one or a default if none)
                const mainSubject = teacherSubjects.length > 0 ? teacherSubjects[0] : "General";

                return {
                    name: name,
                    subjects: teacherSubjects,
                    mainSubject: mainSubject,
                    assigned_class: null, // Removed feature
                    labPeriod: null, // Removed feature
                    periods: teacherAssignments.map(a => ({
                        class_name: a.class_name,
                        subject: a.subject,
                        noOfPeriods: a.noOfPeriods
                    }))
                };
            });

            // Save current state for "Edit Teachers" functionality
            // We need to save the *transformed* structure to be compatible with how we reload it in useEffect
            setSavedTeachersData(teachersPayload);

            const requestData = {
                userId: user?.id || "anonymous",
                title: title,
                workingDays: parseInt(workingDays) || 5,
                periods: parseInt(periods) || 8,
                classes: classes.filter(c => c.trim()),
                rooms: state?.classrooms || [],
                labs: state?.labs || [],
                batches: batches || ['B1', 'B2'],
                subjects: subjects.filter(s => s.course_name.trim()).map(s => ({
                    ...s,
                    L: parseInt(s.L) || 0,
                    T: parseInt(s.T) || 0,
                    P: parseInt(s.P) || 0,
                    total_hours: (parseInt(s.L) || 0) + (parseInt(s.T) || 0) + (parseInt(s.P) || 0)
                })),
                teachers: teachersPayload
            };

            const baseUrl = import.meta.env.VITE_API_BASE_URL || "http://localhost:8000";
            const response = await fetch(`${baseUrl}/generate`, {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify(requestData),
            });

            const data = await response.json();

            if (data.status === "ERROR" || data.status === "INFEASIBLE") {
                setError(data.message || "Failed to generate timetable");
                setErrorDetails(data);
                return;
            }

            if (!response.ok) throw new Error(data.detail || "Failed to generate timetable");

            if (!data.class_timetable || Object.keys(data.class_timetable).length === 0) {
                setError("No feasible timetable could be generated.");
                setErrorDetails(data);
                return;
            }

            setTimetableData(data);

        } catch (err) {
            console.error("Error generating timetable:", err);
            setError(err.message || "Failed to generate timetable");
        } finally {
            setLoading(false);
            window.scrollTo(0, 0);
        }
    };

    const handleBackToTeachers = () => {
        setTimetableData(null);
        setError("");
        setErrorDetails(null);
    };



    if (timetableData) {
        return (
            <div className="dark-gradient-bg-ge">
                <div className="container-ge">
                    <div className="timetable-header">
                        <h2 className="section-title-ge">Generated Timetable</h2>
                        <div className="action-buttons-container">
                            <div style={{ color: "#6ee7b7", fontSize: "0.85rem", fontWeight: 600, display: "flex", alignItems: "center", gap: "0.4rem", background: "rgba(16,185,129,0.1)", padding: "0.4rem 0.8rem", borderRadius: "8px" }}>
                                ✅ Auto-saved to Dashboard
                            </div>
                            <button className="action-button edit-button" onClick={handleBackToTeachers}>
                                <span className="button-icon-td">👥</span> Edit Teachers
                            </button>
                            <button className="action-button primary-button" onClick={() => navigate("/edit-timetable", { state: { ...timetableData, id: timetableId } })}>
                                <span className="button-icon-td">✏️</span> Edit timetable
                            </button>
                        </div>
                    </div>
                    <TimetableDisplay
                        classTimetable={timetableData.class_timetable}
                        teacherTimetable={timetableData.teacher_timetable}
                    />
                </div>
            </div>
        );
    }

    return (
        <div className="dark-gradient-bg-ge">
            <div className="container-ge">
                <h2 className="section-title-ge">Manage Teachers & Assignments</h2>

                {error && (
                    <div className="error-alert" style={{ marginBottom: '1rem' }}>
                        <AlertTriangle className="icon-ge" /> {error}
                    </div>
                )}

                {/* Section 1: Add Teachers */}
                <div className="card-ge" style={{ marginBottom: '2rem', padding: '1.5rem', background: 'rgba(255,255,255,0.05)' }}>
                    <h3 className="text-xl font-bold mb-4">1. Add Teachers</h3>
                    <div className="flex gap-4 mb-4">
                        <input
                            type="text"
                            className="form-input-ge"
                            placeholder="Teacher Name"
                            value={newTeacherName}
                            onChange={(e) => setNewTeacherName(e.target.value)}
                            onKeyPress={(e) => e.key === 'Enter' && handleAddTeacher()}
                        />
                        <button className="add-button-ge" onClick={handleAddTeacher} style={{ width: 'auto', whiteSpace: 'nowrap' }}>
                            <Plus className="icon-ge" /> Add Teacher
                        </button>
                    </div>

                    <div className="flex flex-wrap gap-2">
                        {teachersList.map((name, idx) => (
                            <div key={idx} className="badge-ge" style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', padding: '0.5rem 1rem', background: 'rgba(99, 102, 241, 0.2)' }}>
                                <span>{name}</span>
                                <button onClick={() => handleDeleteTeacher(name)} className="text-red-400 hover:text-red-300">
                                    <X size={14} />
                                </button>
                            </div>
                        ))}
                        {teachersList.length === 0 && <span className="text-gray-500 italic">No teachers added yet.</span>}
                    </div>
                </div>

                {/* Section 2: Assignments */}
                <div className="card-ge" style={{ marginBottom: '2rem', padding: '1.5rem', background: 'rgba(255,255,255,0.05)' }}>
                    <h3 className="text-xl font-bold mb-4">2. Assign Load</h3>
                    <div className="grid grid-cols-1 md:grid-cols-5 gap-4 mb-4 items-end">
                        <div>
                            <label className="input-label">Class</label>
                            <select className="form-select-ge" value={selectedClass} onChange={(e) => setSelectedClass(e.target.value)}>
                                <option value="">Select Class</option>
                                {classes.map((c, i) => <option key={i} value={c}>{c}</option>)}
                            </select>
                        </div>
                        <div>
                            <label className="input-label">Subject</label>
                            <select
                                className="form-select-ge"
                                value={selectedSubject}
                                onChange={(e) => {
                                    const subjName = e.target.value;
                                    setSelectedSubject(subjName);
                                    // Auto-fill periods if subject found
                                    const subjObj = subjects.find(s => s.course_name === subjName);
                                    if (subjObj) {
                                        const total = (parseInt(subjObj.L) || 0) + (parseInt(subjObj.T) || 0) + (parseInt(subjObj.P) || 0);
                                        if (total > 0) setNumPeriods(total.toString());
                                    }
                                }}
                            >
                                <option value="">Select Subject</option>
                                {subjects
                                    .filter(s => !selectedClass || s.class_name === selectedClass || !s.class_name)
                                    .map((s, i) => (
                                        <option key={i} value={s.course_name}>
                                            {s.course_name} {s.course_code ? `(${s.course_code})` : ''}
                                        </option>
                                    ))}
                            </select>
                        </div>
                        <div>
                            <label className="input-label">Teacher</label>
                            <select className="form-select-ge" value={selectedTeacher} onChange={(e) => setSelectedTeacher(e.target.value)}>
                                <option value="">Select Teacher</option>
                                {teachersList.map((t, i) => <option key={i} value={t}>{t}</option>)}
                            </select>
                        </div>
                        <div>
                            <label className="input-label">Periods/Week</label>
                            <input
                                type="number"
                                className="form-input-ge"
                                value={numPeriods}
                                onChange={(e) => setNumPeriods(e.target.value)}
                                placeholder="e.g. 4"
                            />
                        </div>
                        <button className="add-button-ge" onClick={handleAddAssignment} style={{ height: '42px', margin: 0 }}>
                            <Plus className="icon-ge" /> Add
                        </button>
                    </div>

                    {/* Assignments Table */}
                    {assignments.length > 0 && (
                        <div className="overflow-x-auto">
                            <table className="w-full text-left border-collapse">
                                <thead>
                                    <tr className="border-b border-gray-700 text-gray-400">
                                        <th className="p-2">Class</th>
                                        <th className="p-2">Subject</th>
                                        <th className="p-2">Teacher</th>
                                        <th className="p-2">Periods</th>
                                        <th className="p-2">Action</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {assignments.map((a, idx) => (
                                        <tr key={idx} className="border-b border-gray-800 hover:bg-gray-800/30">
                                            <td className="p-2">{a.class_name}</td>
                                            <td className="p-2">{a.subject}</td>
                                            <td className="p-2">{a.teacher_name}</td>
                                            <td className="p-2">{a.noOfPeriods}</td>
                                            <td className="p-2">
                                                <button onClick={() => handleDeleteAssignment(idx)} className="text-red-500 hover:text-red-400">
                                                    <Trash2 size={18} />
                                                </button>
                                            </td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>
                    )}
                </div>

                <div className="next-button-container-ge">
                    <button
                        className="next-button-ge"
                        onClick={generateTimetable}
                        disabled={loading}
                    >
                        {loading ? (
                            <>
                                <Loader2 className="arrow-icon-ge animate-spin" />
                                Generating...
                            </>
                        ) : (
                            "Generate Timetable"
                        )}
                    </button>
                </div>
            </div>
        </div>
    );
}

export default AddTeacher;
