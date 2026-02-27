import React, { useState, useRef, useEffect } from 'react';
import { ChevronDown, Check } from 'lucide-react';

const DropdownChecklist = ({ options, selected, onChange }) => {
    const [isOpen, setIsOpen] = useState(false);
    const dropdownRef = useRef(null);

    useEffect(() => {
        const handleClickOutside = (event) => {
            if (dropdownRef.current && !dropdownRef.current.contains(event.target)) {
                setIsOpen(false);
            }
        };

        document.addEventListener('mousedown', handleClickOutside);
        return () => {
            document.removeEventListener('mousedown', handleClickOutside);
        };
    }, []);

    const handleToggle = (option) => {
        const newSelected = selected.includes(option)
            ? selected.filter(item => item !== option)
            : [...selected, option];
        onChange(newSelected);
    };

    const filteredOptions = options.filter(option => option.trim() !== '');

    return (
        <div className="dropdown form-input-ge position-relative" ref={dropdownRef} style={{ cursor: "pointer" }}>
            <div
                className="d-flex justify-content-between"
                onClick={() => setIsOpen(!isOpen)}
                style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}
            >
                <span>
                    {selected.length > 0
                        ? `${selected.join(", ")}`
                        : 'Select subjects'
                    }
                </span>
                <ChevronDown size={16} />
            </div>

            {isOpen && (
                <div className="dropdown-menu show w-100 p-0 position-absolute" style={{
                    maxHeight: '200px',
                    overflowY: 'auto',
                    position: 'absolute',
                    top: '100%',
                    left: 0,
                    right: 0,
                    zIndex: 1000,
                    background: '#1e293b',
                    border: '1px solid rgba(255,255,255,0.1)',
                    borderRadius: '0 0 12px 12px',
                    marginTop: '4px'
                }}>
                    {filteredOptions.map((option, index) => (
                        <div
                            key={index}
                            className={`dropdown-item d-flex align-items-center`}
                            onClick={() => handleToggle(option)}
                            style={{
                                cursor: 'pointer',
                                padding: '0.75rem 1rem',
                                display: 'flex',
                                alignItems: 'center',
                                borderBottom: '1px solid rgba(255,255,255,0.05)'
                            }}
                        >
                            <div className="me-2" style={{ width: '20px', height: '20px', marginRight: '10px', display: 'flex', alignItems: 'center' }}>
                                {selected.includes(option) && <Check size={16} color="#10b981" />}
                            </div>
                            <span>{option}</span>
                        </div>
                    ))}
                    {filteredOptions.length === 0 && (
                        <div className="dropdown-item text-muted" style={{ padding: '1rem', color: '#94a3b8' }}>No subjects available</div>
                    )}
                </div>
            )}
        </div>
    );
};

export default DropdownChecklist;
