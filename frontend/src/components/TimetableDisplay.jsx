import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { useParams } from 'react-router-dom';
import { Play, MessageSquare, Send, X } from 'lucide-react';

const TimetableDisplay = () => {
    const { id } = useParams();
    const [timetable, setTimetable] = useState(null);
    const [loading, setLoading] = useState(false);

    // View State
    const [view, setView] = useState('class'); // 'class', 'faculty', 'room', 'lab'
    const [selectedId, setSelectedId] = useState('');

    // Data for Dropdowns
    const [resources, setResources] = useState(null);
    const [facultyList, setFacultyList] = useState([]);

    // Chatbot State
    const [chatOpen, setChatOpen] = useState(false);
    const [messages, setMessages] = useState([
        { role: 'system', content: 'Hello! I am your Timetable AI Assistant. Ask me anything about the schedule.' }
    ]);
    const [input, setInput] = useState('');

    // Syllabus State
    const [syllabusMap, setSyllabusMap] = useState({}); // class_name -> [subjects]

    // Fetch Data on Mount
    useEffect(() => {
        const fetchData = async () => {
            try {
                const [resResources, resFaculty] = await Promise.all([
                    axios.get('http://localhost:8000/generate/resources'),
                    axios.get('http://localhost:8000/generate/faculty')
                ]);
                setResources(resResources.data);
                setFacultyList(resFaculty.data);

                // Fetch Syllabus for all classes to get Subject Names
                if (resResources.data?.classes) {
                    const sylMap = {};
                    await Promise.all(resResources.data.classes.map(async (cls) => {
                        try {
                            const res = await axios.get(`http://localhost:8000/generate/syllabus/${cls.name}`);
                            sylMap[cls.name] = res.data;
                        } catch (e) {
                            console.error(`Error fetching syllabus for ${cls.name}`, e);
                        }
                    }));
                    setSyllabusMap(sylMap);
                }

                // Set default selection if available
                if (resResources.data?.classes?.length > 0) {
                    setSelectedId(resResources.data.classes[0].name);
                }

                // Fetch specific timetable if ID is present
                if (id) {
                    const resTimetable = await axios.get(`http://localhost:8000/get-timetable/${id}`);
                    setTimetable(resTimetable.data);
                }
            } catch (error) {
                console.error("Error fetching data:", error);
            }
        };
        fetchData();
    }, [id]);

    // Update selection when view changes
    React.useEffect(() => {
        if (!resources) return;
        if (view === 'class' && resources.classes.length > 0) setSelectedId(resources.classes[0].name);
        if (view === 'faculty' && facultyList.length > 0) setSelectedId(facultyList[0].name);
        if (view === 'room' && resources.classrooms.length > 0) setSelectedId(resources.classrooms[0].name);
        if (view === 'lab' && resources.labs.length > 0) setSelectedId(resources.labs[0].name);
    }, [view, resources, facultyList]);

    const [error, setError] = useState(null);

    const handleGenerate = async () => {
        setLoading(true);
        setError(null);
        try {
            const res = await axios.post('http://localhost:8000/generate/run');
            setTimetable(res.data.data);
            // alert('Timetable Generated Successfully!'); // Optional: toast is better, but removing alert is good.
        } catch (error) {
            console.error(error);
            setError(error.response?.data?.detail || error.message);
        } finally {
            setLoading(false);
        }
    };

    const handleSendMessage = async () => {
        if (!input.trim()) return;
        const userMsg = { role: 'user', content: input };
        setMessages([...messages, userMsg]);
        setInput('');

        try {
            const res = await axios.post('http://localhost:8000/ai/chat-timetable', { query: input });
            const aiMsg = { role: 'system', content: res.data.response };
            setMessages(prev => [...prev, aiMsg]);
        } catch (error) {
            setMessages(prev => [...prev, { role: 'system', content: 'Error connecting to AI.' }]);
        }
    };

    // Helper to get subject name
    const getSubjectName = (className, code) => {
        if (!syllabusMap[className]) return code;
        const subj = syllabusMap[className].find(s => s.course_code === code);
        return subj ? subj.course_name : code;
    };

    // Helper to render grid
    const renderGrid = () => {
        if (!timetable) return null;

        const days = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri'];
        const periods = [1, 2, 3, 4, 5, 6, 7, 8];

        return (
            <div className="overflow-x-auto">
                <table className="w-full border-collapse">
                    <thead>
                        <tr>
                            <th className="timetable-header">Day / Period</th>
                            {periods.map(p => <th key={p} className="timetable-header">{p}</th>)}
                        </tr>
                    </thead>
                    <tbody>
                        {days.map((day, dIdx) => (
                            <tr key={day}>
                                <td className="timetable-cell font-bold bg-gray-800">{day}</td>
                                {periods.map(p => {
                                    // Filter slots based on View and SelectedId
                                    const slots = timetable.slots.filter(s => {
                                        const isDayPeriod = s.day === String(dIdx) && s.period === p;
                                        if (!isDayPeriod) return false;

                                        if (view === 'class') return s.class_name === selectedId;
                                        if (view === 'faculty') return s.faculty === selectedId;
                                        if (view === 'room') return s.room === selectedId;
                                        if (view === 'lab') return s.room === selectedId;
                                        return false;
                                    });

                                    return (
                                        <td key={p} className="timetable-cell h-32 align-top">
                                            <div className="timetable-cell-content">
                                                {slots.map((slot, idx) => {
                                                    const subjectName = getSubjectName(slot.class_name, slot.subject);
                                                    const roomDisplay = (slot.room && slot.room !== 'TBD') ? slot.room : null;

                                                    return (
                                                        <div key={idx} className="timetable-slot">
                                                            <strong>{subjectName}</strong>
                                                            {/* Removed Class Name as per request */}
                                                            {roomDisplay && <span>{roomDisplay}</span>}
                                                            <span>{slot.faculty}</span>
                                                            {slot.batch && <span className="text-xs text-gray-400">Batch: {slot.batch}</span>}
                                                        </div>
                                                    );
                                                })}
                                            </div>
                                        </td>
                                    );
                                })}
                            </tr>
                        ))}
                    </tbody>
                </table>
            </div>
        );
    };

    return (
        <div className="p-6 relative min-h-screen">
            <div className="flex justify-between items-center mb-6">
                <h2 className="text-2xl font-bold">Step 5: Generated Timetable</h2>
                <button
                    className="btn btn-primary flex items-center gap-2 text-lg px-6 py-2"
                    onClick={handleGenerate}
                    disabled={loading}
                >
                    {loading ? 'Generating...' : <><Play size={20} /> Generate Timetable</>}
                </button>
            </div>

            {/* Controls */}
            <div className="card">
                <div className="tabs">
                    <div className={`tab ${view === 'class' ? 'active' : ''}`} onClick={() => setView('class')}>Class View</div>
                    <div className={`tab ${view === 'faculty' ? 'active' : ''}`} onClick={() => setView('faculty')}>Faculty View</div>
                    <div className={`tab ${view === 'room' ? 'active' : ''}`} onClick={() => setView('room')}>Classroom View</div>
                    <div className={`tab ${view === 'lab' ? 'active' : ''}`} onClick={() => setView('lab')}>Lab View</div>
                </div>

                <div className="flex items-center gap-4">
                    <label className="font-bold">Select {view.charAt(0).toUpperCase() + view.slice(1)}:</label>
                    <select
                        className="form-select max-w-xs"
                        value={selectedId}
                        onChange={(e) => setSelectedId(e.target.value)}
                    >
                        {view === 'class' && resources?.classes?.map(c => <option key={c.id} value={c.name}>{c.name}</option>)}
                        {view === 'faculty' && facultyList?.map(f => <option key={f.id} value={f.name}>{f.name}</option>)}
                        {view === 'room' && resources?.classrooms?.filter(r => !r.is_lab).map(r => <option key={r.id} value={r.name}>{r.name}</option>)}
                        {view === 'lab' && resources?.labs?.map(l => <option key={l.id} value={l.name}>{l.name}</option>)}
                    </select>
                </div>
            </div>

            {/* Error Display */}
            {error && (
                <div className="bg-red-900 border-l-4 border-red-500 text-red-100 p-4 mb-6 rounded" role="alert">
                    <h3 className="font-bold flex items-center gap-2">❌ Generation Failed</h3>
                    <p>{error}</p>
                </div>
            )}

            {timetable ? (
                <div className="space-y-6">
                    {/* Warnings Panel */}
                    {timetable.warnings && timetable.warnings.length > 0 && (
                        <div className="bg-yellow-900 border-l-4 border-yellow-500 text-yellow-100 p-4 rounded" role="alert">
                            <h3 className="font-bold flex items-center gap-2">⚠️ Potential Issues Detected</h3>
                            <ul className="list-disc ml-5 mt-2 text-sm">
                                {timetable.warnings.map((w, i) => <li key={i}>{w}</li>)}
                            </ul>
                        </div>
                    )}

                    <div className="card">
                        {renderGrid()}
                    </div>
                </div>
            ) : (
                <div className="text-center text-gray-500 mt-20">
                    <p className="text-xl">No timetable generated yet.</p>
                    <p>Complete steps 1-4 and click Generate.</p>
                </div>
            )}

            {/* Chatbot Widget */}
            <div className={`fixed bottom-6 right-6 w-96 bg-gray-800 border border-gray-700 rounded-lg shadow-2xl flex flex-col transition-all ${chatOpen ? 'h-96' : 'h-14'}`}>
                <div
                    className="p-4 bg-blue-600 rounded-t-lg cursor-pointer flex justify-between items-center"
                    onClick={() => setChatOpen(!chatOpen)}
                >
                    <div className="flex items-center gap-2 font-bold text-white">
                        <MessageSquare size={20} /> AI Assistant
                    </div>
                    {chatOpen ? <X size={20} /> : null}
                </div>

                {chatOpen && (
                    <>
                        <div className="flex-1 p-4 overflow-y-auto space-y-3 bg-gray-900">
                            {messages.map((m, i) => (
                                <div key={i} className={`p-2 rounded max-w-[80%] ${m.role === 'user' ? 'bg-blue-600 ml-auto' : 'bg-gray-700'}`}>
                                    {m.content}
                                </div>
                            ))}
                        </div>
                        <div className="p-2 border-t border-gray-700 flex gap-2 bg-gray-800 rounded-b-lg">
                            <input
                                className="flex-1 bg-gray-700 border border-gray-600 rounded px-3 py-1 text-white focus:outline-none"
                                placeholder="Ask about the schedule..."
                                value={input}
                                onChange={(e) => setInput(e.target.value)}
                                onKeyPress={(e) => e.key === 'Enter' && handleSendMessage()}
                            />
                            <button className="btn btn-primary p-2" onClick={handleSendMessage}>
                                <Send size={16} />
                            </button>
                        </div>
                    </>
                )}
            </div>
        </div>
    );
};

export default TimetableDisplay;
