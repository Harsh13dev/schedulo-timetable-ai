import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { Plus, Trash2, Save, User } from 'lucide-react';

const AddTeacher = () => {
    const [faculty, setFaculty] = useState([]);

    useEffect(() => {
        fetchFaculty();
    }, []);

    const fetchFaculty = async () => {
        try {
            const res = await axios.get('http://localhost:8000/generate/faculty');
            if (res.data && res.data.length > 0) setFaculty(res.data);
            else setFaculty([{ id: 'f1', name: '', email: '' }]);
        } catch (error) {
            console.error(error);
        }
    };

    const handleChange = (index, field, value) => {
        const newFaculty = [...faculty];
        newFaculty[index][field] = value;
        if (field === 'name') newFaculty[index].id = value.toLowerCase().replace(/\s/g, '_');
        setFaculty(newFaculty);
    };

    const handleAdd = () => {
        setFaculty([...faculty, { id: '', name: '', email: '' }]);
    };

    const handleRemove = (index) => {
        const newFaculty = [...faculty];
        newFaculty.splice(index, 1);
        setFaculty(newFaculty);
    };

    const handleSave = async () => {
        try {
            await axios.post('http://localhost:8000/generate/faculty', faculty);
            alert('Faculty list saved successfully!');
        } catch (error) {
            console.error(error);
            alert('Error saving faculty.');
        }
    };

    return (
        <div className="p-6">
            <h2 className="text-2xl font-bold mb-6">Step 3: Add Faculty</h2>

            <div className="card">
                <div className="mb-4 grid grid-cols-12 gap-4 font-bold text-gray-400 border-b border-gray-700 pb-2">
                    <div className="col-span-1 text-center">#</div>
                    <div className="col-span-5">Name</div>
                    <div className="col-span-5">Email (Optional)</div>
                    <div className="col-span-1">Action</div>
                </div>

                {faculty.map((f, idx) => (
                    <div key={idx} className="grid grid-cols-12 gap-4 mb-2 items-center">
                        <div className="col-span-1 text-center text-gray-500">{idx + 1}</div>
                        <div className="col-span-5">
                            <div className="flex items-center gap-2">
                                <User size={16} className="text-gray-500" />
                                <input
                                    className="form-input mb-0"
                                    value={f.name}
                                    onChange={(e) => handleChange(idx, 'name', e.target.value)}
                                    placeholder="Faculty Name"
                                />
                            </div>
                        </div>
                        <div className="col-span-5">
                            <input
                                className="form-input mb-0"
                                value={f.email}
                                onChange={(e) => handleChange(idx, 'email', e.target.value)}
                                placeholder="Email Address"
                            />
                        </div>
                        <div className="col-span-1">
                            <button className="btn btn-danger p-2" onClick={() => handleRemove(idx)}>
                                <Trash2 size={16} />
                            </button>
                        </div>
                    </div>
                ))}

                <div className="mt-6 flex gap-4">
                    <button className="btn btn-primary flex items-center gap-2" onClick={handleAdd}>
                        <Plus size={20} /> Add Faculty
                    </button>
                    <button className="btn btn-success flex items-center gap-2 ml-auto" onClick={handleSave}>
                        <Save size={20} /> Save List
                    </button>
                </div>
            </div>
        </div>
    );
};

export default AddTeacher;
