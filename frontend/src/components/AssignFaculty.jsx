import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { Save, Plus, Trash2 } from 'lucide-react';

const AssignFaculty = () => {
    const [resources, setResources] = useState({ classes: [], labs: [], batches: [] });
    const [faculty, setFaculty] = useState([]);
    const [syllabus, setSyllabus] = useState({}); // class -> subjects
    const [assignments, setAssignments] = useState([]);

    const [selectedClass, setSelectedClass] = useState('');
    const [selectedSubject, setSelectedSubject] = useState('');
    const [selectedFaculty, setSelectedFaculty] = useState('');
    const [loadType, setLoadType] = useState('L'); // L, P, T
    const [selectedBatches, setSelectedBatches] = useState([]);
    const [selectedLab, setSelectedLab] = useState('');

    useEffect(() => {
        fetchData();
    }, []);

    const fetchData = async () => {
        try {
            const [resRes, resFac, resAssign] = await Promise.all([
                axios.get('http://localhost:8000/generate/resources'),
                axios.get('http://localhost:8000/generate/faculty'),
                axios.get('http://localhost:8000/generate/assign')
            ]);

            setResources(resRes.data || { classes: [], labs: [], batches: [] });
            setFaculty(resFac.data || []);
            if (resAssign.data) setAssignments(resAssign.data);

            if (resRes.data?.classes?.length > 0) {
                setSelectedClass(resRes.data.classes[0].name);
                fetchSyllabus(resRes.data.classes[0].name);
            }
        } catch (error) {
            console.error(error);
        }
    };

    const fetchSyllabus = async (className) => {
        try {
            const res = await axios.get(`http://localhost:8000/generate/syllabus/${className}`);
            setSyllabus(prev => ({ ...prev, [className]: res.data }));
        } catch (error) {
            console.error(error);
        }
    };

    const handleClassChange = (e) => {
        const cls = e.target.value;
        setSelectedClass(cls);
        if (!syllabus[cls]) fetchSyllabus(cls);
    };

    const handleAddAssignment = () => {
        if (!selectedClass || !selectedSubject || !selectedFaculty) return;

        // Find subject details to get hours
        const subj = syllabus[selectedClass]?.find(s => s.course_code === selectedSubject);
        if (!subj) return;

        let hours = 0;
        if (loadType === 'L') hours = subj.L;
        else if (loadType === 'T') hours = subj.T;
        else if (loadType === 'P') hours = subj.P;

        if (hours === 0) {
            alert(`Selected subject has 0 hours for ${loadType}.`);
            return;
        }

        const newAssign = {
            id: `assign_${Date.now()}`,
            faculty_id: selectedFaculty,
            subject_code: selectedSubject,
            class_name: selectedClass,
            type: loadType,
            hours: hours,
            batch_ids: (loadType === 'P' || loadType === 'T') ? selectedBatches : [],
            lab_id: (loadType === 'P' || loadType === 'T') ? selectedLab : null
        };

        setAssignments([...assignments, newAssign]);
    };

    const handleRemoveAssignment = (index) => {
        const newAssign = [...assignments];
        newAssign.splice(index, 1);
        setAssignments(newAssign);
    };

    const handleSave = async () => {
        try {
            await axios.post('http://localhost:8000/generate/assign', assignments);
            alert('Assignments saved successfully!');
        } catch (error) {
            console.error(error);
            alert('Error saving assignments.');
        }
    };

    const currentSubjects = syllabus[selectedClass] || [];

    return (
        <div className="p-6">
            <h2 className="text-2xl font-bold mb-6">Step 4: Assign Faculty & Load</h2>

            <div className="card mb-8">
                <div className="grid grid-cols-2 gap-4 mb-4">
                    <div>
                        <label className="block mb-1 text-sm text-gray-400">Class</label>
                        <select className="form-select" value={selectedClass} onChange={handleClassChange}>
                            {resources.classes.map(c => <option key={c.id} value={c.name}>{c.name}</option>)}
                        </select>
                    </div>
                    <div>
                        <label className="block mb-1 text-sm text-gray-400">Subject</label>
                        <select className="form-select" value={selectedSubject} onChange={(e) => setSelectedSubject(e.target.value)}>
                            <option value="">Select Subject</option>
                            {currentSubjects.map(s => (
                                <option key={s.course_code} value={s.course_code}>
                                    {s.course_name} ({s.course_code})
                                </option>
                            ))}
                        </select>
                    </div>
                    <div>
                        <label className="block mb-1 text-sm text-gray-400">Faculty</label>
                        <select className="form-select" value={selectedFaculty} onChange={(e) => setSelectedFaculty(e.target.value)}>
                            <option value="">Select Faculty</option>
                            {faculty.map(f => <option key={f.id} value={f.id}>{f.name}</option>)}
                        </select>
                    </div>
                    <div>
                        <label className="block mb-1 text-sm text-gray-400">Type</label>
                        <select className="form-select" value={loadType} onChange={(e) => setLoadType(e.target.value)}>
                            <option value="L">Lecture (L)</option>
                            <option value="P">Practical (P)</option>
                            <option value="T">Tutorial (T)</option>
                        </select>
                    </div>
                </div>

                {(loadType === 'P' || loadType === 'T') && (
                    <div className="grid grid-cols-2 gap-4 mb-4 bg-gray-800 p-4 rounded">
                        <div>
                            <label className="block mb-1 text-sm text-gray-400">Batches</label>
                            <select multiple className="form-select h-24"
                                value={selectedBatches}
                                onChange={(e) => setSelectedBatches(Array.from(e.target.selectedOptions, option => option.value))}>
                                {resources.batches.map(b => <option key={b.id} value={b.id}>{b.name}</option>)}
                            </select>
                            <small className="text-gray-500">Hold Ctrl to select multiple</small>
                        </div>
                        <div>
                            <label className="block mb-1 text-sm text-gray-400">Lab / Room</label>
                            <select className="form-select" value={selectedLab} onChange={(e) => setSelectedLab(e.target.value)}>
                                <option value="">Select Lab</option>
                                {resources.labs.map(l => <option key={l.id} value={l.id}>{l.name}</option>)}
                                {resources.classrooms.filter(r => r.is_lab).map(r => <option key={r.id} value={r.id}>{r.name}</option>)}
                            </select>
                        </div>
                    </div>
                )}

                <button className="btn btn-primary w-full flex justify-center items-center gap-2" onClick={handleAddAssignment}>
                    <Plus size={20} /> Add Assignment
                </button>
            </div>

            <div className="card">
                <div className="flex justify-between items-center mb-4">
                    <h3 className="text-xl font-bold">Current Assignments</h3>
                    <button className="btn btn-success flex items-center gap-2" onClick={handleSave}>
                        <Save size={20} /> Save All
                    </button>
                </div>

                <table className="w-full">
                    <thead>
                        <tr>
                            <th>Class</th>
                            <th>Subject</th>
                            <th>Faculty</th>
                            <th>Type</th>
                            <th>Hours</th>
                            <th>Details</th>
                            <th>Action</th>
                        </tr>
                    </thead>
                    <tbody>
                        {assignments.map((a, idx) => {
                            const facName = faculty.find(f => f.id === a.faculty_id)?.name || a.faculty_id;
                            const subjName = syllabus[a.class_name]?.find(s => s.course_code === a.subject_code)?.course_name || a.subject_code;
                            return (
                                <tr key={idx}>
                                    <td>{a.class_name}</td>
                                    <td>{subjName}</td>
                                    <td>{facName}</td>
                                    <td><span className={`px-2 py-1 rounded text-xs font-bold ${a.type === 'L' ? 'bg-blue-900 text-blue-200' : 'bg-green-900 text-green-200'}`}>{a.type}</span></td>
                                    <td>{a.hours}</td>
                                    <td>
                                        {a.type !== 'L' && (
                                            <span className="text-xs text-gray-400">
                                                Batch: {a.batch_ids.join(', ')} | Lab: {a.lab_id}
                                            </span>
                                        )}
                                    </td>
                                    <td>
                                        <button className="text-red-500" onClick={() => handleRemoveAssignment(idx)}><Trash2 size={16} /></button>
                                    </td>
                                </tr>
                            );
                        })}
                    </tbody>
                </table>
            </div>
        </div>
    );
};

export default AssignFaculty;
