import React, { useState, useEffect } from "react";
import { useLocation, useNavigate, useParams } from "react-router";
import axios from "axios";
import jsPDF from "jspdf";
import html2canvas from "html2canvas";
import * as XLSX from "xlsx";
import { saveAs } from "file-saver";
import {
    AlertTriangle, RefreshCw, Download, FileSpreadsheet,
    Users, BookOpen, FlaskConical, Building2, ChevronDown,
    Edit2, UserCog, CalendarDays
} from "lucide-react";

/* ─── CSS ───────────────────────────────────────────── */
const css = `
.tt-page {
    min-height: 100vh;
    padding-top: 88px;
    padding-bottom: 4rem;
    color: white;
}
.tt-inner {
    max-width: 1260px;
    margin: 0 auto;
    padding: 0 1.5rem;
}

/* ── Header card ── */
.tt-header-card {
    background: rgba(255,255,255,0.04);
    border: 1px solid rgba(255,255,255,0.1);
    backdrop-filter: blur(12px);
    border-radius: 20px;
    padding: 1.5rem 2rem;
    display: flex;
    align-items: center;
    justify-content: space-between;
    flex-wrap: wrap;
    gap: 1rem;
    margin-bottom: 1.5rem;
}
.tt-title {
    font-family: 'Lexend', sans-serif;
    font-weight: 800;
    font-size: 1.5rem;
    background: linear-gradient(135deg, #c7d2fe, #818cf8);
    -webkit-background-clip: text;
    -webkit-text-fill-color: transparent;
    background-clip: text;
    margin: 0;
}
.tt-header-actions { display: flex; gap: .75rem; flex-wrap: wrap; }
.tt-btn {
    display: flex; align-items: center; gap: .45rem;
    padding: .55rem 1.1rem;
    border-radius: 10px;
    border: 1px solid transparent;
    font-family: 'Lexend', sans-serif;
    font-size: .82rem; font-weight: 600;
    cursor: pointer; transition: all .2s;
    white-space: nowrap;
}
.tt-btn-indigo {
    background: rgba(99,102,241,.15);
    border-color: rgba(99,102,241,.35);
    color: #a5b4fc;
}
.tt-btn-indigo:hover { background: rgba(99,102,241,.28); transform: translateY(-1px); }
.tt-btn-mint {
    background: rgba(16,185,129,.12);
    border-color: rgba(16,185,129,.3);
    color: #6ee7b7;
}
.tt-btn-mint:hover { background: rgba(16,185,129,.24); transform: translateY(-1px); }
.tt-btn-primary {
    background: linear-gradient(135deg,#6366f1,#4f46e5);
    border-color: rgba(99,102,241,.5);
    color: white;
    box-shadow: 0 4px 14px rgba(99,102,241,.35);
}
.tt-btn-primary:hover { transform: translateY(-2px); box-shadow: 0 6px 20px rgba(99,102,241,.5); }
.tt-btn-amber {
    background: rgba(245,158,11,.12);
    border-color: rgba(245,158,11,.3);
    color: #fcd34d;
}
.tt-btn-amber:hover { background: rgba(245,158,11,.24); transform: translateY(-1px); }

/* ── View mode tabs ── */
.tt-tabs-row {
    display: flex; gap: .75rem; flex-wrap: wrap;
    margin-bottom: 1.25rem;
}
.tt-tab {
    display: flex; align-items: center; gap: .5rem;
    padding: .6rem 1.4rem;
    border-radius: 8px;
    border: 1px solid #334155;
    background: #1e293b;
    color: #cbd5e1;
    font-family: 'Lexend', sans-serif;
    font-size: .85rem; font-weight: 600;
    cursor: pointer; transition: all .2s;
}
.tt-tab:hover { background: #334155; color: white; border-color: #475569; }
.tt-tab.active {
    background: linear-gradient(135deg, #6366f1, #4f46e5);
    border-color: #818cf8;
    color: white;
    box-shadow: 0 4px 14px rgba(99,102,241,.35);
}

/* ── Controls bar ── */
.tt-controls-bar {
    display: flex; align-items: center;
    justify-content: space-between;
    flex-wrap: wrap; gap: 1rem;
    margin-bottom: 1.5rem;
}
.tt-select-wrapper { position: relative; }
.tt-select {
    appearance: none;
    background: #1e293b;
    border: 1px solid #334155;
    color: white;
    font-family: 'Lexend', sans-serif;
    font-size: .85rem; font-weight: 500;
    padding: .6rem 2.5rem .6rem 1rem;
    border-radius: 8px;
    cursor: pointer;
    min-width: 200px;
    transition: border-color .2s;
}
.tt-select:focus { outline: none; border-color: rgba(99,102,241,.5); }
.tt-select option { background: #1e1b4b; color: white; }
.tt-select-icon {
    position: absolute; right: .75rem; top: 50%;
    transform: translateY(-50%);
    color: #64748b; pointer-events: none;
}
.tt-export-btns { display: flex; gap: .6rem; }

/* ── Timetable card ── */
.tt-card {
    background: #0f172a; /* Solid dark slate */
    border: 1px solid #334155;
    border-radius: 16px;
    overflow: hidden;
    margin-bottom: 2.5rem;
    box-shadow: 0 10px 30px rgba(0,0,0,0.5);
}
.tt-card-header {
    padding: 1.25rem 1.5rem;
    background: #1e293b;
    border-bottom: 2px solid #334155;
    display: flex; align-items: center; gap: .75rem;
    flex-wrap: wrap;
}
.tt-card-label {
    font-family: 'Lexend', sans-serif;
    font-weight: 700; font-size: 1.1rem; color: white;
}
.tt-badge {
    background: #4f46e5;
    color: white;
    font-family: 'Lexend', sans-serif;
    font-size: .75rem; font-weight: 700;
    padding: .25rem .75rem;
    border-radius: 100px;
    letter-spacing: .05em;
    text-transform: uppercase;
}

/* ── Table ── */
.tt-table-wrap { overflow-x: auto; padding: 0; }
.tt-table {
    width: 100%; border-collapse: collapse;
    min-width: 600px;
}
.tt-th {
    background: #1e293b;
    color: #94a3b8;
    font-family: 'Lexend', sans-serif;
    font-size: .75rem; font-weight: 700;
    letter-spacing: .06em; text-transform: uppercase;
    padding: 1rem 1rem;
    border-bottom: 2px solid #334155;
    white-space: nowrap;
    text-align: center;
}
.tt-th:first-child { text-align: left; min-width: 90px; }
.tt-day-cell {
    background: #1e293b;
    color: #cbd5e1;
    font-family: 'Lexend', sans-serif;
    font-size: .85rem; font-weight: 700;
    padding: 1.2rem 1rem;
    border-right: 2px solid #334155;
    border-bottom: 1px solid #334155;
    white-space: nowrap;
    vertical-align: middle;
}
.tt-cell {
    padding: .75rem;
    background: #0f172a;
    border-bottom: 1px solid #1e293b;
    border-right: 1px solid #1e293b;
    vertical-align: middle;
    text-align: center;
    transition: background .2s;
}
.tt-cell:hover { background: #1e293b; }
.tt-free {
    color: #475569;
    font-size: .8rem;
    font-family: 'Lexend', sans-serif;
    font-weight: 600;
    letter-spacing: .04em;
}

/* ── Slots ── */
.tt-slot {
    background: #312e81; /* Indigo normal */
    border-left: 4px solid #6366f1;
    border-radius: 6px;
    padding: .6rem .75rem;
    min-width: 120px;
    display: flex;
    flex-direction: column;
    text-align: left;
    box-shadow: 0 2px 4px rgba(0,0,0,0.2);
}
.tt-slot-lab {
    background: #064e3b; /* Emerald lab */
    border-left: 4px solid #10b981;
}
.tt-slot-teacher {
    background: #78350f; /* Amber/Orange teacher */
    border-left: 4px solid #f59e0b;
}
.tt-slot-subject {
    font-family: 'Lexend', sans-serif;
    font-size: .8rem; font-weight: 800;
    color: white; line-height: 1.3;
    display: block; margin-bottom: .25rem;
}
.tt-slot-faculty {
    font-family: 'Inter', sans-serif;
    font-size: .7rem; color: #cbd5e1;
    font-weight: 500;
    display: block; margin-bottom: .4rem;
}
.tt-slot-tags {
    display: flex; gap: 0.3rem; flex-wrap: wrap;
}
.tt-slot-tag {
    display: inline-flex;
    align-items: center;
    background: rgba(0,0,0,0.3);
    border-radius: 4px;
    font-size: .65rem; color: #e2e8f0;
    font-weight: 600;
    padding: 0.15rem .4rem;
    font-family: 'Inter', sans-serif;
}

/* ── Section divider (for "all" mode) ── */
.tt-section-divider {
    display: flex; align-items: center;
    gap: 1rem; margin: 2rem 0 1rem;
    padding: 0 1.5rem;
}
.tt-section-name {
    font-family: 'Lexend', sans-serif;
    font-weight: 700; font-size: .95rem;
    color: #a5b4fc; white-space: nowrap;
}
.tt-section-line {
    flex: 1; height: 1px;
    background: linear-gradient(to right, rgba(99,102,241,.3), transparent);
}

/* ── Error / empty states ── */
.tt-error-card {
    background: rgba(251,113,133,.07);
    border: 1px solid rgba(251,113,133,.25);
    border-radius: 20px;
    padding: 3rem 2rem;
    text-align: center;
    margin: 2rem auto;
    max-width: 600px;
}
.tt-error-icon { color: #fb7185; margin-bottom: 1rem; }
.tt-error-title {
    font-family: 'Lexend', sans-serif;
    font-size: 1.3rem; font-weight: 700;
    color: #fda4af; margin-bottom: .75rem;
}
.tt-error-msg { color: #64748b; font-size: .9rem; line-height: 1.6; margin-bottom: 1.5rem; }
`;

const VIEW_MODES = [
    { key: "class", label: "Class", Icon: BookOpen },
    { key: "teacher", label: "Teacher", Icon: Users },
    { key: "lab", label: "Lab", Icon: FlaskConical },
    { key: "classroom", label: "Classroom", Icon: Building2 },
];

/* ─── helpers ─────────────────────────────────────────── */
const getDayNames = (n) =>
    ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"].slice(0, Math.min(n, 7));

const getPeriodNames = (n) =>
    Array.from({ length: n }, (_, i) => `P${i + 1}`);

function getCellText(cell) {
    if (!cell || cell === "Free") return "Free";
    if (Array.isArray(cell))
        return cell.map(c => {
            let s = `${c.subject} (${c.faculty})`;
            if (c.batch) s += ` {B:${c.batch}}`;
            return s;
        }).join(" / ");
    if (typeof cell === "object") {
        let t = `${cell.subject} (${cell.faculty})`;
        if (cell.room) t += ` [${cell.room}]`;
        if (cell.batch) t += ` {B:${cell.batch}}`;
        return t;
    }
    return String(cell);
}

/* ─── Cell renderer ───────────────────────────────────── */
function TimetableCell({ cell, viewMode }) {
    if (!cell || cell === "Free") {
        return <div className="tt-free">—</div>;
    }

    const renderSlot = (item, key) => {
        const isLab = (item.room || "").toLowerCase().includes("lab");
        return (
            <div key={key} className={`tt-slot ${isLab ? "tt-slot-lab" : viewMode === "teacher" ? "tt-slot-teacher" : ""}`}>
                <span className="tt-slot-subject">{item.subject}</span>
                {item.faculty && <span className="tt-slot-faculty">{item.faculty}</span>}
                <div className="tt-slot-tags">
                    {item.room && <span className="tt-slot-tag">{item.room}</span>}
                    {item.batch && <span className="tt-slot-tag">Batch {item.batch}</span>}
                    {viewMode === "teacher" && item.class_name && <span className="tt-slot-tag">{item.class_name}</span>}
                </div>
            </div>
        );
    };

    if (Array.isArray(cell)) {
        return <div style={{ display: "flex", flexDirection: "column", gap: "4px" }}>{cell.map((c, i) => renderSlot(c, i))}</div>;
    }
    if (typeof cell === "object") return renderSlot(cell, 0);
    return <div className="tt-slot"><span className="tt-slot-subject">{cell}</span></div>;
}

/* ─── Timetable grid ──────────────────────────────────── */
function TimetableGrid({ data, viewMode }) {
    if (!data || data.length === 0)
        return <div style={{ padding: "2rem", color: "#475569", textAlign: "center" }}>No data available</div>;

    const numDays = data.length;
    const numPeriods = Math.max(...data.map(d => Array.isArray(d) ? d.length : 0));
    const days = getDayNames(numDays);
    const periods = getPeriodNames(numPeriods);

    return (
        <div className="tt-table-wrap">
            <table className="tt-table">
                <thead>
                    <tr>
                        <th className="tt-th">Day</th>
                        {periods.map(p => <th key={p} className="tt-th">{p}</th>)}
                    </tr>
                </thead>
                <tbody>
                    {data.map((dayData, di) => (
                        <tr key={di}>
                            <td className="tt-day-cell">{days[di]}</td>
                            {Array.from({ length: numPeriods }, (_, pi) => (
                                <td key={pi} className="tt-cell">
                                    <TimetableCell cell={dayData[pi]} viewMode={viewMode} />
                                </td>
                            ))}
                        </tr>
                    ))}
                </tbody>
            </table>
        </div>
    );
}

/* ─── Main component ──────────────────────────────────── */
const TimetableDisplay = ({
    classTimetable: initialClass,
    teacherTimetable: initialTeacher,
    labTimetable: initialLab,
    classroomTimetable: initialClassroom,
    showEditOptions,
}) => {
    const location = useLocation();
    const navigate = useNavigate();
    const { id } = useParams();

    const [viewMode, setViewMode] = useState("class");
    const [selectedItem, setSelectedItem] = useState("all");
    const [classTimetable, setClassTimetable] = useState(initialClass || {});
    const [teacherTimetable, setTeacherTimetable] = useState(initialTeacher || {});
    const [labTimetable, setLabTimetable] = useState(initialLab || {});
    const [classroomTimetable, setClassroomTimetable] = useState(initialClassroom || {});
    const [errorMessage, setErrorMessage] = useState("");
    const [errorDetails, setErrorDetails] = useState(null);
    const [isLoading, setIsLoading] = useState(false);
    const [workingDays, setWorkingDays] = useState(5);
    const [periodsPerDay, setPeriodsPerDay] = useState(8);

    /* load data ─── */
    useEffect(() => {
        window.scrollTo(0, 0);
        const loadData = async () => {
            if (location.state) {
                if (location.state.classTimetable) setClassTimetable(location.state.classTimetable);
                if (location.state.teacherTimetable) setTeacherTimetable(location.state.teacherTimetable);
                if (location.state.labTimetable) setLabTimetable(location.state.labTimetable);
                if (location.state.classroomTimetable) setClassroomTimetable(location.state.classroomTimetable);
                if (location.state.workingDays) setWorkingDays(Math.min(location.state.workingDays, 7));
                if (location.state.periods) setPeriodsPerDay(Math.max(location.state.periods, 1));
                if (location.state.status === "ERROR" || location.state.status === "INFEASIBLE") {
                    setErrorMessage(location.state.message || "An error occurred");
                    setErrorDetails(location.state.error_details || null);
                }
            } else if (id) {
                setIsLoading(true);
                try {
                    const res = await axios.get(`http://localhost:8000/get-timetable/${id}`);
                    const data = res.data;
                    if (data.class_timetable) setClassTimetable(data.class_timetable);
                    if (data.teacher_timetable) setTeacherTimetable(data.teacher_timetable);
                    if (data.lab_timetable) setLabTimetable(data.lab_timetable);
                    if (data.classroom_timetable) setClassroomTimetable(data.classroom_timetable);
                    if (data.workingDays) setWorkingDays(data.workingDays);
                    if (data.periods) setPeriodsPerDay(data.periods);
                } catch {
                    setErrorMessage("Failed to load timetable data.");
                } finally {
                    setIsLoading(false);
                }
            }
        };
        loadData();
    }, [location, id]);

    const getCurrentData = () => {
        switch (viewMode) {
            case "class": return classTimetable;
            case "teacher": return teacherTimetable;
            case "lab": return labTimetable;
            case "classroom": return classroomTimetable;
            default: return classTimetable;
        }
    };

    const currentData = getCurrentData();
    const items = currentData ? Object.keys(currentData) : [];

    useEffect(() => {
        if (items.length > 0 && selectedItem !== "all" && !items.includes(selectedItem))
            setSelectedItem("all");
    }, [items, selectedItem, viewMode]);

    /* exports ─── */
    const exportAsPDF = async () => {
        const itemsToExport = selectedItem === "all" ? items : [selectedItem];
        const container = document.createElement("div");
        container.style.cssText = "position:absolute;left:-9999px;width:1120px;background:#fff;padding:20px;font-family:sans-serif;";

        for (const item of itemsToExport) {
            const data = currentData[item];
            if (!data) continue;
            const sec = document.createElement("div");
            sec.style.marginBottom = "40px";
            const h = document.createElement("h3");
            h.textContent = `${viewMode.toUpperCase()}: ${item}`;
            h.style.cssText = "margin-bottom:10px;color:#000;font-size:16px;font-weight:bold;";
            sec.appendChild(h);

            const numPeriods = Math.max(...data.map(d => Array.isArray(d) ? d.length : 0));
            const days = getDayNames(data.length);
            const periods = getPeriodNames(numPeriods);

            const tbl = document.createElement("table");
            tbl.style.cssText = "width:100%;border-collapse:collapse;font-size:11px;";
            const thead = document.createElement("thead");
            const hrow = document.createElement("tr");
            ["Day", ...periods].forEach(t => {
                const th = document.createElement("th");
                th.textContent = t;
                th.style.cssText = "border:1px solid #333;padding:8px 6px;background:#f8fafc;color:#000;font-weight:bold;";
                hrow.appendChild(th);
            });
            thead.appendChild(hrow);
            tbl.appendChild(thead);

            const tbody = document.createElement("tbody");
            data.forEach((row, di) => {
                const tr = document.createElement("tr");
                const td0 = document.createElement("td");
                td0.textContent = days[di];
                td0.style.cssText = "border:1px solid #333;padding:8px 6px;font-weight:bold;color:#000;background:#f8fafc;";
                tr.appendChild(td0);
                for (let p = 0; p < numPeriods; p++) {
                    const td = document.createElement("td");
                    td.textContent = getCellText(row[p]);
                    td.style.cssText = "border:1px solid #333;padding:8px 6px;color:#000;";
                    tr.appendChild(td);
                }
                tbody.appendChild(tr);
            });
            tbl.appendChild(tbody);
            sec.appendChild(tbl);
            container.appendChild(sec);
        }

        document.body.appendChild(container);
        try {
            const canvas = await html2canvas(container, { scale: 1.5 });
            const imgData = canvas.toDataURL("image/jpeg", 0.9);
            const pdf = new jsPDF("landscape", "mm", "a4");
            const pw = pdf.internal.pageSize.getWidth();
            const ph = (canvas.height * pw) / canvas.width;
            pdf.addImage(imgData, "JPEG", 0, 0, pw, ph);
            pdf.save(`${viewMode}_timetable.pdf`);
        } catch (e) { console.error(e); } finally {
            document.body.removeChild(container);
        }
    };

    const exportAsExcel = () => {
        const wb = XLSX.utils.book_new();

        const views = [
            { name: "Class", data: classTimetable },
            { name: "Teacher", data: teacherTimetable },
            { name: "Lab", data: labTimetable },
            { name: "Classroom", data: classroomTimetable }
        ];

        views.forEach(v => {
            if (!v.data || Object.keys(v.data).length === 0) return;
            const rows = [];

            Object.keys(v.data).forEach(item => {
                const data = v.data[item];
                if (!data) return;
                const np = Math.max(...data.map(d => Array.isArray(d) ? d.length : 0));
                rows.push([`${v.name.toUpperCase()}: ${item}`]);
                rows.push(["Day", ...getPeriodNames(np)]);
                const days = getDayNames(data.length);
                data.forEach((row, di) => {
                    const cells = Array.from({ length: np }, (_, pi) => getCellText(row[pi]));
                    rows.push([days[di], ...cells]);
                });
                rows.push([]);
            });

            if (rows.length > 0) {
                const ws = XLSX.utils.aoa_to_sheet(rows);
                XLSX.utils.book_append_sheet(wb, ws, `${v.name} View`);
            }
        });

        if (wb.SheetNames.length === 0) {
            const ws = XLSX.utils.aoa_to_sheet([["No data available"]]);
            XLSX.utils.book_append_sheet(wb, ws, "Data");
        }

        const out = XLSX.write(wb, { bookType: "xlsx", type: "array" });
        saveAs(new Blob([out], { type: "application/octet-stream" }), `Full_Timetables.xlsx`);
    };

    /* ── error / loading states ── */
    const hasError = !!errorMessage || location.state?.status === "ERROR" || location.state?.status === "INFEASIBLE";
    const hasNoData = !currentData || Object.keys(currentData).length === 0;

    if (isLoading) return (
        <div className="tt-page" style={{ display: "flex", alignItems: "center", justifyContent: "center" }}>
            <style>{css}</style>
            <div style={{ textAlign: "center", color: "#64748b" }}>
                <div style={{ width: 48, height: 48, border: "3px solid rgba(99,102,241,.3)", borderTopColor: "#6366f1", borderRadius: "50%", animation: "spin 0.8s linear infinite", margin: "0 auto 1rem" }} />
                <p style={{ fontFamily: "Lexend", fontWeight: 600 }}>Loading timetable…</p>
                <style>{`@keyframes spin{to{transform:rotate(360deg)}}`}</style>
            </div>
        </div>
    );

    if (hasError || (hasNoData && !showEditOptions)) return (
        <div className="tt-page">
            <style>{css}</style>
            <div className="tt-inner">
                <div className="tt-error-card">
                    <AlertTriangle size={48} className="tt-error-icon" />
                    <div className="tt-error-title">{hasError ? "Generation Failed" : "No Timetable Data"}</div>
                    <p className="tt-error-msg">{errorMessage || "No timetable data is available for the requested view."}</p>
                    <button className="tt-btn tt-btn-indigo" onClick={() => navigate("/generate/add-teachers", { state: location.state })}>
                        <RefreshCw size={15} /> Try Again
                    </button>
                </div>
            </div>
        </div>
    );

    /* ── main render ── */
    const Cap = s => s.charAt(0).toUpperCase() + s.slice(1);
    const viewIcon = VIEW_MODES.find(v => v.key === viewMode)?.Icon || BookOpen;

    return (
        <div className="tt-page">
            <style>{css}</style>
            <div className="tt-inner">

                {/* ── Header card with title + edit buttons ── */}
                {location.state?.timetableId && !showEditOptions && (
                    <div className="tt-header-card">
                        <div style={{ display: "flex", alignItems: "center", gap: ".75rem" }}>
                            <div style={{ width: 42, height: 42, background: "linear-gradient(135deg,#6366f1,#10b981)", borderRadius: 12, display: "flex", alignItems: "center", justifyContent: "center" }}>
                                <CalendarDays size={20} color="white" />
                            </div>
                            <h2 className="tt-title">{location.state.title || "Timetable"}</h2>
                        </div>
                        <div className="tt-header-actions">
                            <button className="tt-btn tt-btn-indigo"
                                onClick={() => navigate("/edit-timetable", { state: { ...location.state, classTimetable, teacherTimetable, labTimetable, classroomTimetable } })}>
                                <Edit2 size={14} /> Edit Timetable
                            </button>
                            <button className="tt-btn tt-btn-mint"
                                onClick={() => navigate("/generate/add-teachers", { state: location.state })}>
                                <UserCog size={14} /> Edit Teachers
                            </button>
                        </div>
                    </div>
                )}

                {/* ── View mode tabs ── */}
                <div className="tt-tabs-row">
                    {VIEW_MODES.map(({ key, label, Icon }) => (
                        <button
                            key={key}
                            className={`tt-tab ${viewMode === key ? "active" : ""}`}
                            onClick={() => { setViewMode(key); setSelectedItem("all"); }}
                        >
                            <Icon size={15} /> {label} View
                        </button>
                    ))}
                </div>

                {/* ── Controls bar ── */}
                <div className="tt-controls-bar">
                    <div className="tt-select-wrapper">
                        <select
                            className="tt-select"
                            value={selectedItem}
                            onChange={e => setSelectedItem(e.target.value)}
                        >
                            <option value="all">All {viewMode === 'class' ? 'Classes' : Cap(viewMode) + 's'}</option>
                            {items.map(item => <option key={item} value={item}>{item}</option>)}
                        </select>
                        <ChevronDown size={16} className="tt-select-icon" />
                    </div>

                    <div className="tt-export-btns">
                        <button className="tt-btn tt-btn-amber" onClick={exportAsExcel}>
                            <FileSpreadsheet size={15} /> Excel
                        </button>
                        <button className="tt-btn tt-btn-primary" onClick={exportAsPDF}>
                            <Download size={15} /> Export PDF
                        </button>
                    </div>
                </div>

                {/* ── Timetable content ── */}
                {selectedItem === "all" ? (
                    items.map(item => (
                        <div key={item}>
                            <div className="tt-section-divider">
                                <span className="tt-section-name">{Cap(viewMode)}: {item}</span>
                                <div className="tt-section-line" />
                            </div>
                            <div className="tt-card">
                                <TimetableGrid data={currentData[item]} viewMode={viewMode} />
                            </div>
                        </div>
                    ))
                ) : (
                    <div className="tt-card">
                        <div className="tt-card-header">
                            <div className="tt-card-label">{Cap(viewMode)}: {selectedItem}</div>
                            <span className="tt-badge">{viewMode}</span>
                        </div>
                        <TimetableGrid data={currentData[selectedItem]} viewMode={viewMode} />
                    </div>
                )}

            </div>
        </div>
    );
};

export default TimetableDisplay;
