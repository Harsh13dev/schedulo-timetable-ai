import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { Upload, Save, Trash2, Plus } from 'lucide-react';

const SyllabusUpload = () => {
    const [classes, setClasses] = useState([]);
    const [selectedClass, setSelectedClass] = useState('');
    const [file, setFile] = useState(null);
    const [extractedData, setExtractedData] = useState([]);
    const [loading, setLoading] = useState(false);

    useEffect(() => {
        // Fetch available classes
        axios.get('http://localhost:8000/generate/resources')
            .then(res => {
                if (res.data && res.data.classes) {
                    setClasses(res.data.classes);
                    if (res.data.classes.length > 0) setSelectedClass(res.data.classes[0].name);
                }
            })
            .catch(err => console.error(err));
    }, []);

    const handleFileChange = (e) => {
        setFile(e.target.files[0]);
    };

    const handleUpload = async () => {
        if (!file || !selectedClass) return;
        setLoading(true);
        const formData = new FormData();
        formData.append('file', file);
        formData.append('class_name', selectedClass);

        try {
            const res = await axios.post('http://localhost:8000/ai/extract-syllabus', formData, {
                headers: { 'Content-Type': 'multipart/form-data' }
            });
            setExtractedData(res.data.subjects);
        } catch (error) {
            console.error(error);
            const msg = error.response?.data?.detail || 'Error extracting syllabus. Ensure backend is running.';
            alert(msg);
        } finally {
            setLoading(false);
        }
    };

    const handleDataChange = (index, field, value) => {
        const newData = [...extractedData];
        newData[index][field] = value;
        // Recalculate total
        if (['L', 'T', 'P'].includes(field)) {
            newData[index].total_hours =
                (parseInt(newData[index].L) || 0) +
                (parseInt(newData[index].T) || 0) +
                (parseInt(newData[index].P) || 0);
        }
        setExtractedData(newData);
    };

    const handleDeleteRow = (index) => {
        const newData = [...extractedData];
        newData.splice(index, 1);
        setExtractedData(newData);
    };

    const handleAddRow = () => {
        setExtractedData([...extractedData, {
            course_code: '', course_name: 'New Subject', L: 0, T: 0, P: 0, total_hours: 0
        }]);
    };

    const handleSave = async () => {
        try {
            await axios.post('http://localhost:8000/generate/syllabus', {
                class_name: selectedClass,
                subjects: extractedData
            });
            alert('Syllabus saved successfully!');
        } catch (error) {
            console.error(error);
            alert('Error saving syllabus.');
        }
    };

    return (
        <div className="p-6">
            <h2 className="text-2xl font-bold mb-6">Step 2: Upload Syllabus & Extract Data</h2>

            <div className="card mb-8">
                <div className="flex gap-4 items-end">
                    <div className="flex-1">
                        <label className="block mb-2 text-sm font-bold text-gray-400">Select Class</label>
                        <select
                            className="form-select"
                            value={selectedClass}
                            onChange={(e) => setSelectedClass(e.target.value)}
                        >
                            {classes.map(c => <option key={c.id} value={c.name}>{c.name}</option>)}
                        </select>
                    </div>
                    <div className="flex-1">
                        <label className="block mb-2 text-sm font-bold text-gray-400">Upload PDF</label>
                        <input type="file" className="form-input" accept=".pdf" onChange={handleFileChange} />
                    </div>
                    <button
                        className="btn btn-primary flex items-center gap-2"
                        onClick={handleUpload}
                        disabled={loading}
                    >
                        {loading ? 'Extracting...' : <><Upload size={20} /> Extract Data</>}
                    </button>
                </div>
            </div>

            {extractedData.length > 0 && (
                <div className="card">
                    <div className="flex justify-between items-center mb-4">
                        <h3 className="text-xl font-bold">Extracted Subjects for {selectedClass}</h3>
                        <button className="btn btn-primary flex items-center gap-2" onClick={handleSave}>
                            <Save size={20} /> Save Syllabus
                        </button>
                    </div>

                    <div className="overflow-x-auto">
                        <table>
                            <thead>
                                <tr>
                                    <th>Code</th>
                                    <th>Subject Name</th>
                                    <th className="w-20">L</th>
                                    <th className="w-20">T</th>
                                    <th className="w-20">P</th>
                                    <th className="w-20">Total</th>
                                    <th className="w-20">Actions</th>
                                </tr>
                            </thead>
                            <tbody>
                                {extractedData.map((row, idx) => (
                                    <tr key={idx}>
                                        <td>
                                            <input className="form-input" value={row.course_code}
                                                onChange={(e) => handleDataChange(idx, 'course_code', e.target.value)} />
                                        </td>
                                        <td>
                                            <input className="form-input" value={row.course_name}
                                                onChange={(e) => handleDataChange(idx, 'course_name', e.target.value)} />
                                        </td>
                                        <td>
                                            <input type="number" className="form-input" value={row.L}
                                                onChange={(e) => handleDataChange(idx, 'L', parseInt(e.target.value))} />
                                        </td>
                                        <td>
                                            <input type="number" className="form-input" value={row.T}
                                                onChange={(e) => handleDataChange(idx, 'T', parseInt(e.target.value))} />
                                        </td>
                                        <td>
                                            <input type="number" className="form-input" value={row.P}
                                                onChange={(e) => handleDataChange(idx, 'P', parseInt(e.target.value))} />
                                        </td>
                                        <td className="font-bold text-center">{row.total_hours}</td>
                                        <td>
                                            <button className="text-red-500 hover:text-red-400" onClick={() => handleDeleteRow(idx)}>
                                                <Trash2 size={20} />
                                            </button>
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                        <button className="btn btn-primary mt-4 flex items-center gap-2" onClick={handleAddRow}>
                            <Plus size={16} /> Add Subject
                        </button>
                    </div>
                </div>
            )}
        </div>
    );
};

export default SyllabusUpload;
