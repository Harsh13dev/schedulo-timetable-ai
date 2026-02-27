import React, { useState } from 'react';
import axios from 'axios';
import { Plus, Trash2, Save } from 'lucide-react';

const GeneratePage = () => {
    const [resources, setResources] = useState({
        classes: [{ id: 'FE', name: 'FE' }, { id: 'SE', name: 'SE' }, { id: 'TE', name: 'TE' }, { id: 'BE', name: 'BE' }],
        labs: [{ id: 'lab1', name: 'OS Lab' }],
        classrooms: [{ id: 'c1', name: 'C1', is_lab: false }],
        batches: [{ id: 'b1', name: 'B1' }, { id: 'b2', name: 'B2' }],
        days_per_week: 5,
        periods_per_day: 8
    });

    const handleAddItem = (category, defaultItem) => {
        setResources({
            ...resources,
            [category]: [...resources[category], defaultItem]
        });
    };

    const handleRemoveItem = (category, index) => {
        const newItems = [...resources[category]];
        newItems.splice(index, 1);
        setResources({ ...resources, [category]: newItems });
    };

    const handleChange = (category, index, field, value) => {
        const newItems = [...resources[category]];
        newItems[index][field] = value;
        // Auto-update ID if name changes for simplicity
        if (field === 'name') newItems[index].id = value.toLowerCase().replace(/\s/g, '_');
        setResources({ ...resources, [category]: newItems });
    };

    const handleSave = async () => {
        try {
            await axios.post('http://localhost:8000/generate/resources', resources);
            alert('Resources saved successfully!');
        } catch (error) {
            console.error(error);
            alert('Error saving resources.');
        }
    };

    return (
        <div className="p-6">
            <h2 className="text-2xl font-bold mb-6">Step 1: Define Resources</h2>

            <div className="grid grid-cols-2 gap-6">
                {/* Classes */}
                <div className="card">
                    <h3 className="text-xl font-bold mb-4">Classes</h3>
                    {resources.classes.map((cls, idx) => (
                        <div key={idx} className="flex gap-2 mb-2">
                            <input
                                className="form-input"
                                value={cls.name}
                                onChange={(e) => handleChange('classes', idx, 'name', e.target.value)}
                                placeholder="Class Name (e.g. FE)"
                            />
                            <button className="btn btn-danger" onClick={() => handleRemoveItem('classes', idx)}><Trash2 size={16} /></button>
                        </div>
                    ))}
                    <button className="btn btn-primary w-full flex justify-center items-center gap-2"
                        onClick={() => handleAddItem('classes', { id: '', name: '' })}>
                        <Plus size={16} /> Add Class
                    </button>
                </div>

                {/* Labs */}
                <div className="card">
                    <h3 className="text-xl font-bold mb-4">Labs</h3>
                    {resources.labs.map((lab, idx) => (
                        <div key={idx} className="flex gap-2 mb-2">
                            <input
                                className="form-input"
                                value={lab.name}
                                onChange={(e) => handleChange('labs', idx, 'name', e.target.value)}
                                placeholder="Lab Name"
                            />
                            <button className="btn btn-danger" onClick={() => handleRemoveItem('labs', idx)}><Trash2 size={16} /></button>
                        </div>
                    ))}
                    <button className="btn btn-primary w-full flex justify-center items-center gap-2"
                        onClick={() => handleAddItem('labs', { id: '', name: '' })}>
                        <Plus size={16} /> Add Lab
                    </button>
                </div>

                {/* Classrooms */}
                <div className="card">
                    <h3 className="text-xl font-bold mb-4">Classrooms</h3>
                    {resources.classrooms.map((room, idx) => (
                        <div key={idx} className="flex gap-2 mb-2">
                            <input
                                className="form-input"
                                value={room.name}
                                onChange={(e) => handleChange('classrooms', idx, 'name', e.target.value)}
                                placeholder="Room Name"
                            />
                            <button className="btn btn-danger" onClick={() => handleRemoveItem('classrooms', idx)}><Trash2 size={16} /></button>
                        </div>
                    ))}
                    <button className="btn btn-primary w-full flex justify-center items-center gap-2"
                        onClick={() => handleAddItem('classrooms', { id: '', name: '', is_lab: false })}>
                        <Plus size={16} /> Add Room
                    </button>
                </div>

                {/* Batches */}
                <div className="card">
                    <h3 className="text-xl font-bold mb-4">Batches</h3>
                    {resources.batches.map((batch, idx) => (
                        <div key={idx} className="flex gap-2 mb-2">
                            <input
                                className="form-input"
                                value={batch.name}
                                onChange={(e) => handleChange('batches', idx, 'name', e.target.value)}
                                placeholder="Batch Name"
                            />
                            <button className="btn btn-danger" onClick={() => handleRemoveItem('batches', idx)}><Trash2 size={16} /></button>
                        </div>
                    ))}
                    <button className="btn btn-primary w-full flex justify-center items-center gap-2"
                        onClick={() => handleAddItem('batches', { id: '', name: '' })}>
                        <Plus size={16} /> Add Batch
                    </button>
                </div>
            </div>

            <div className="mt-8 flex justify-end">
                <button className="btn btn-primary text-lg px-8 py-3 flex items-center gap-2" onClick={handleSave}>
                    <Save size={20} /> Save Resources
                </button>
            </div>
        </div>
    );
};

export default GeneratePage;
