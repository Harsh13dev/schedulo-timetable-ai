import { ArrowBigRight, Plus, Loader2, FileText, Trash2 } from "lucide-react";
import { useState, useEffect } from "react";
import { useNavigate, useLocation } from "react-router-dom";
import axios from "axios";
import "./GeneratePage.css";
import toast from "react-hot-toast";
import { useAuth } from "../../context/AuthContext";


function GeneratePage() {
    const [workingDays, setWorkingDays] = useState("");
    const [periods, setPeriods] = useState("");
    const [title, setTitle] = useState("");
    const [subjects, setSubjects] = useState([{ course_code: "", course_name: "", L: 0, T: 0, P: 0 }]);
    const [classes, setClasses] = useState([""]);
    const [labs, setLabs] = useState([""]);
    const [classrooms, setClassrooms] = useState([""]);
    const [batches, setBatches] = useState(["B1", "B2"]);
    const [loadedTeacherData, setLoadedTeacherData] = useState(null);
    const [isExtracting, setIsExtracting] = useState(false);
    const [selectedFile, setSelectedFile] = useState(null);
    const [availableSyllabusClasses, setAvailableSyllabusClasses] = useState([]);
    const [selectedSyllabusClass, setSelectedSyllabusClass] = useState("");
    const [isLoadingSyllabus, setIsLoadingSyllabus] = useState(false);

    const navigate = useNavigate();
    const location = useLocation();
    const { user } = useAuth();
    const params = new URLSearchParams(location.search);
    const loadMode = params.get("load");

    useEffect(() => {
        window.scrollTo(0, 0);

        if (user?.id) {
            if (loadMode === "latest" || loadMode === "resources") {
                fetchLatestData(loadMode);
            }
            fetchAvailableSyllabusClasses();
        }

        if (location.state?.prefilledClasses || location.state?.prefilledSubjects) {
            if (location.state.prefilledClasses) setClasses(location.state.prefilledClasses);
            if (location.state.prefilledSubjects) setSubjects(location.state.prefilledSubjects);
            toast.success("Data pre-filled from syllabus extraction");
            window.history.replaceState({}, document.title); // clear state to prevent loop
        }
    }, [location, user?.id]);

    const fetchAvailableSyllabusClasses = async () => {
        try {
            if (!user?.id) return;
            const baseUrl = import.meta.env.VITE_API_BASE_URL || "http://localhost:8000";
            const res = await axios.get(`${baseUrl}/generate/syllabus-classes/${user.id}`);
            setAvailableSyllabusClasses(res.data || []);
        } catch (error) {
            console.error("Failed to fetch available syllabus classes", error);
        }
    };

    const fetchLatestData = async (mode) => {
        try {
            if (!user?.id) return;
            const baseUrl = import.meta.env.VITE_API_BASE_URL || "http://localhost:8000";
            const response = await fetch(`${baseUrl}/get-timetables/${user.id}`);
            const data = await response.json();

            if (data && data.length > 0) {
                const latest = data[0];

                // Always load resources
                setClasses(latest.classes || [""]);

                // Handle subjects: convert strings to objects if necessary
                let loadedSubjects = latest.subjects || [""];
                if (loadedSubjects.length > 0 && typeof loadedSubjects[0] === 'string') {
                    loadedSubjects = loadedSubjects.map(s => ({ course_code: "", course_name: s, L: 0, T: 0, P: 0 }));
                } else if (loadedSubjects.length === 0) {
                    loadedSubjects = [{ course_code: "", course_name: "", L: 0, T: 0, P: 0 }];
                }
                setSubjects(loadedSubjects);

                setLabs(latest.labs || [""]);
                setClassrooms(latest.classrooms || [""]);
                setBatches(latest.batches || ["B1", "B2"]);

                if (mode === "latest") {
                    // Load full config
                    setTitle(latest.title || "");
                    setWorkingDays(latest.workingDays || 5);
                    setPeriods(latest.periods || 8);
                    setLoadedTeacherData(latest.teacherData || null);
                    toast.success("Loaded full configuration from latest timetable");
                } else {
                    // Resources only
                    toast.success("Loaded existing classes and subjects");
                }
            } else {
                toast.error("No existing timetables found");
            }
        } catch (error) {
            console.error("Error fetching latest data:", error);
            toast.error("Failed to load existing resources");
        }
    };

    const handleLoadSavedSyllabus = async () => {
        if (!selectedSyllabusClass) {
            toast.error("Please select a class first");
            return;
        }
        if (!user?.id) {
            toast.error("You must be logged in to load a syllabus");
            return;
        }
        setIsLoadingSyllabus(true);
        try {
            const baseUrl = import.meta.env.VITE_API_BASE_URL || "http://localhost:8000";
            const res = await axios.get(`${baseUrl}/generate/syllabus/${selectedSyllabusClass}/${user.id}`);
            const fetchedSubjects = res.data;

            if (fetchedSubjects && fetchedSubjects.length > 0) {
                const currentSubjects = subjects.filter(s => s.course_name.trim() !== "");

                const formattedSubjects = fetchedSubjects.map(s => ({
                    course_code: s.course_code || "",
                    course_name: s.course_name || "",
                    class_name: selectedSyllabusClass,
                    L: parseInt(s.L) || 0,
                    T: parseInt(s.T) || 0,
                    P: parseInt(s.P) || 0
                }));

                setSubjects([...currentSubjects, ...formattedSubjects]);
                toast.success(`Loaded ${formattedSubjects.length} subjects for ${selectedSyllabusClass}`);

                if (!classes.includes(selectedSyllabusClass)) {
                    const currentClasses = classes.filter(c => c.trim() !== "");
                    setClasses([...currentClasses, selectedSyllabusClass]);
                }
            } else {
                toast.error(`No saved subjects found for ${selectedSyllabusClass}`);
            }
        } catch (error) {
            console.error("Error loading syllabus:", error);
            toast.error("Failed to load saved syllabus");
        } finally {
            setIsLoadingSyllabus(false);
            setSelectedSyllabusClass("");
        }
    };

    const handleFileSelect = (e) => {
        if (e.target.files && e.target.files[0]) {
            setSelectedFile(e.target.files[0]);
        }
    };

    const handleExtract = async () => {
        if (!selectedFile) {
            toast.error("Please select a file first");
            return;
        }

        // Get the selected class from the dropdown
        const selectEl = document.getElementById('syllabus-class-select');
        const selectedClass = selectEl ? selectEl.value : "";

        // Use the selected class, or default to the first class if available, or "New Class"
        let classNameForExtraction = selectedClass;

        if (!classNameForExtraction || classNameForExtraction === "") {
            const validClasses = classes.filter(c => c.trim() !== "");
            if (validClasses.length > 0) {
                classNameForExtraction = validClasses[0];
            } else {
                classNameForExtraction = "New Class";
            }
        }

        setIsExtracting(true);
        const formData = new FormData();
        formData.append('file', selectedFile);
        formData.append('class_name', classNameForExtraction);

        try {
            const baseUrl = import.meta.env.VITE_API_BASE_URL || "http://localhost:8000";
            const res = await axios.post(`${baseUrl}/ai/extract-syllabus`, formData, {
                headers: {
                    'Content-Type': 'multipart/form-data'
                }
            });

            const extractedSubjects = res.data.subjects;
            if (extractedSubjects && extractedSubjects.length > 0) {
                // Filter out empty default subject if it exists
                const currentSubjects = subjects.filter(s => s.course_name.trim() !== "");

                // Ensure extracted subjects have all required fields
                const formattedSubjects = extractedSubjects.map(s => {
                    const l = parseInt(s.L) || 0;
                    const t = parseInt(s.T) || 0;
                    const p = parseInt(s.P) || 0;
                    return {
                        course_code: s.course_code || "",
                        course_name: s.course_name || "",
                        class_name: classNameForExtraction, // Tag with class
                        L: l,
                        T: t,
                        P: p,
                        total_hours: l + t + p
                    };
                });

                const newSubjects = [...currentSubjects, ...formattedSubjects];
                setSubjects(newSubjects);
                toast.success(`Extracted ${extractedSubjects.length} subjects for ${classNameForExtraction}`);

                // Save it for future reuse
                if (user?.id) {
                    try {
                        await axios.post(`${baseUrl}/generate/syllabus`, {
                            userId: user.id,
                            class_name: classNameForExtraction,
                            subjects: formattedSubjects
                        });
                        fetchAvailableSyllabusClasses(); // Refresh dropdown
                    } catch (e) {
                        console.error("Failed to save syllabus to DB", e);
                    }
                }
            } else {
                toast.error("No subjects found in the syllabus");
            }
        } catch (error) {
            console.error("Extraction error:", error);
            toast.error("Failed to extract syllabus. Please try again.");
        } finally {
            setIsExtracting(false);
            setSelectedFile(null);
            // Reset file input
            const fileInput = document.getElementById('syllabus-file-input');
            if (fileInput) fileInput.value = "";
        }
    };

    const handleChangeClasses = (index, value) => {
        const newClasses = [...classes];
        newClasses[index] = value;
        setClasses(newClasses);
    };

    const handleChangeClassroom = (index, value) => {
        const newClassrooms = [...classrooms];
        newClassrooms[index] = value;
        setClassrooms(newClassrooms);
    };

    const handleAddLab = () => {
        setLabs([...labs, ""]);
    };

    const handleChangeLab = (index, value) => {
        const newLabs = [...labs];
        newLabs[index] = value;
        setLabs(newLabs);
    };

    const handleAddBatch = () => {
        setBatches([...batches, ""]);
    };

    const handleChangeBatch = (index, value) => {
        const newBatches = [...batches];
        newBatches[index] = value;
        setBatches(newBatches);
    };

    const handleAddClassroom = () => {
        setClassrooms([...classrooms, ""]);
    };

    const handleAddClasses = () => {
        setClasses([...classes, ""]);
    };

    const handleAddSubject = () => {
        setSubjects([...subjects, { course_code: "", course_name: "", class_name: "", L: 0, T: 0, P: 0 }]);
    };

    const handleSubjectChange = (index, field, value) => {
        const newSubjects = [...subjects];

        // Handle legacy string subjects
        if (typeof newSubjects[index] === 'string') {
            newSubjects[index] = {
                course_code: "",
                course_name: newSubjects[index],
                L: 0, T: 0, P: 0
            };
        }

        newSubjects[index][field] = value;
        setSubjects(newSubjects);
    };

    const handleDeleteSubject = (index) => {
        const newSubjects = [...subjects];
        newSubjects.splice(index, 1);
        setSubjects(newSubjects);
    };

    const handleNext = () => {
        // Validate input before proceeding
        if (!workingDays || !periods) {
            alert("Please enter working days and periods per day");
            return;
        }

        if (workingDays > 7) {
            toast.error("Number of working days cannot exceed 7")
            window.scrollTo(0, 0);
            return;
        }

        const validClasses = classes.filter(c => c.trim() !== "");
        const validSubjects = subjects.filter(s => s.course_name.trim() !== "");

        if (validClasses.length === 0 || validSubjects.length === 0) {
            alert("Please add at least one class and one subject");
            return;
        }

        navigate("/generate/add-teachers", {
            state: {
                classes: validClasses,
                subjects: validSubjects, // Passing full objects now
                labs: labs.filter(l => l.trim() !== ""),
                classrooms: classrooms.filter(c => c.trim() !== ""),
                batches: batches.filter(b => b.trim() !== ""),
                workingDays,
                periods,
                title,
                teacherData: loadedTeacherData,
                timetableId: null
            },
        });
    };

    return (
        <div className="dark-gradient-bg-ge">
            <div className="container-ge">
                <div className="input-section-ge">
                    <h3 className="section-title-ge">Title</h3>
                    <input
                        type="text"
                        className="form-input-ge"
                        placeholder="Enter timetable title"
                        value={title}
                        onChange={(e) => setTitle(e.target.value)}
                    />
                </div>

                <div className="input-section-ge">
                    <h3 className="section-title-ge">No of working days</h3>
                    <input
                        type="number"
                        className="form-input-ge"
                        placeholder="Enter working days (e.g., 5)"
                        value={workingDays}
                        onChange={(e) => setWorkingDays(e.target.value)}
                    />
                </div>

                <div className="input-section-ge">
                    <h3 className="section-title-ge">No of periods per day</h3>
                    <input
                        type="number"
                        className="form-input-ge"
                        placeholder="Enter periods per day (e.g., 8)"
                        value={periods}
                        onChange={(e) => setPeriods(e.target.value)}
                    />
                </div>

                <div className="section-ge">
                    <h3 className="section-title-ge">Add Classes</h3>
                    <div className="input-group-ge">
                        {classes.map((clas, index) => {
                            return (
                                <input
                                    key={index}
                                    type="text"
                                    className="form-input-ge input-item-ge"
                                    placeholder={`Class ${index + 1} (e.g., SE, TE)`}
                                    value={clas}
                                    onChange={(e) => handleChangeClasses(index, e.target.value)}
                                />
                            );
                        })}

                        <button
                            onClick={handleAddClasses}
                            className="add-button-ge"
                        >
                            <Plus className="icon-ge" />
                            <span>Add one more Class</span>
                        </button>
                    </div>
                </div>

                <div className="section-ge">
                    <h3 className="section-title-ge">Add Labs</h3>
                    <div className="input-group-ge">
                        {labs.map((lab, index) => {
                            return (
                                <input
                                    key={index}
                                    type="text"
                                    className="form-input-ge input-item-ge"
                                    placeholder={`Lab ${index + 1} (e.g., OS Lab)`}
                                    value={lab}
                                    onChange={(e) => handleChangeLab(index, e.target.value)}
                                />
                            );
                        })}

                        <button
                            onClick={handleAddLab}
                            className="add-button-ge"
                        >
                            <Plus className="icon-ge" />
                            <span>Add one more Lab</span>
                        </button>
                    </div>
                </div>

                <div className="section-ge">
                    <h3 className="section-title-ge">Add Batches</h3>
                    <div className="input-group-ge">
                        {batches.map((batch, index) => {
                            return (
                                <input
                                    key={index}
                                    type="text"
                                    className="form-input-ge input-item-ge"
                                    placeholder={`Batch ${index + 1} (e.g., B1, B2)`}
                                    value={batch}
                                    onChange={(e) => handleChangeBatch(index, e.target.value)}
                                />
                            );
                        })}

                        <button
                            onClick={handleAddBatch}
                            className="add-button-ge"
                        >
                            <Plus className="icon-ge" />
                            <span>Add one more Batch</span>
                        </button>
                    </div>
                </div>

                <div className="section-ge">
                    <h3 className="section-title-ge">Add Classrooms</h3>
                    <div className="input-group-ge">
                        {classrooms.map((room, index) => {
                            return (
                                <input
                                    key={index}
                                    type="text"
                                    className="form-input-ge input-item-ge"
                                    placeholder={`Room ${index + 1} (e.g., C101)`}
                                    value={room}
                                    onChange={(e) => handleChangeClassroom(index, e.target.value)}
                                />
                            );
                        })}

                        <button
                            onClick={handleAddClassroom}
                            className="add-button-ge"
                        >
                            <Plus className="icon-ge" />
                            <span>Add one more Room</span>
                        </button>
                    </div>
                </div>

                {
                    loadMode !== "resources" && (
                        <div className="section-ge" style={{ background: 'rgba(99, 102, 241, 0.1)', border: '1px dashed rgba(99, 102, 241, 0.3)' }}>
                            <h3 className="section-title-ge" style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                                <FileText size={20} />
                                AI Syllabus Extraction
                            </h3>
                            <p style={{ color: 'rgba(255,255,255,0.6)', marginBottom: '1rem', fontSize: '0.9rem' }}>
                                Select a class and upload its syllabus PDF to automatically extract subjects.
                            </p>
                            <div className="file-upload-wrapper" style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
                                <select
                                    id="syllabus-class-select"
                                    className="form-select-ge"
                                    style={{ width: '100%', padding: '0.5rem', background: 'rgba(0,0,0,0.2)', border: '1px solid rgba(255,255,255,0.1)', color: 'white' }}
                                    defaultValue=""
                                >
                                    <option value="" disabled>Select Class for Syllabus</option>
                                    {classes.filter(c => c.trim() !== "").map((c, i) => (
                                        <option key={i} value={c}>{c}</option>
                                    ))}
                                </select>

                                <div style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
                                    <input
                                        id="syllabus-file-input"
                                        type="file"
                                        accept=".pdf"
                                        onChange={handleFileSelect}
                                        className="form-input-ge"
                                        style={{ padding: '0.5rem', flex: 1 }}
                                        disabled={isExtracting}
                                    />
                                    <button
                                        onClick={handleExtract}
                                        className="add-button-ge"
                                        style={{ width: 'auto', margin: 0, height: '42px', opacity: selectedFile ? 1 : 0.5 }}
                                        disabled={isExtracting || !selectedFile}
                                    >
                                        {isExtracting ? (
                                            <>
                                                <Loader2 className="animate-spin" size={20} />
                                                Extracting...
                                            </>
                                        ) : (
                                            <>
                                                <FileText size={20} />
                                                Extract
                                            </>
                                        )}
                                    </button>
                                </div>
                            </div>
                        </div>
                    )
                }

                {
                    loadMode === "resources" && (
                        <div className="section-ge" style={{ background: 'rgba(16, 185, 129, 0.1)', border: '1px dashed rgba(16, 185, 129, 0.3)', marginTop: '20px' }}>
                            <h3 className="section-title-ge" style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                                <FileText size={20} />
                                Load Saved Syllabus
                            </h3>
                            <p style={{ color: 'rgba(255,255,255,0.6)', marginBottom: '1rem', fontSize: '0.9rem' }}>
                                Select a class below to load its subjects directly from the database.
                            </p>
                            <div className="file-upload-wrapper" style={{ display: 'flex', flexDirection: 'row', gap: '1rem', alignItems: 'center' }}>
                                <select
                                    className="form-select-ge"
                                    style={{ flex: 1, padding: '0.5rem', background: 'rgba(0,0,0,0.2)', border: '1px solid rgba(255,255,255,0.1)', color: 'white' }}
                                    value={selectedSyllabusClass}
                                    onChange={(e) => setSelectedSyllabusClass(e.target.value)}
                                >
                                    <option value="" disabled>Select Class from Database</option>
                                    {availableSyllabusClasses.map((c, i) => (
                                        <option key={i} value={c}>{c}</option>
                                    ))}
                                </select>
                                <button
                                    onClick={handleLoadSavedSyllabus}
                                    className="add-button-ge"
                                    style={{ width: 'auto', margin: 0, height: '42px', opacity: selectedSyllabusClass ? 1 : 0.5 }}
                                    disabled={isLoadingSyllabus || !selectedSyllabusClass}
                                >
                                    {isLoadingSyllabus ? (
                                        <>
                                            <Loader2 className="animate-spin" size={20} />
                                            Loading...
                                        </>
                                    ) : (
                                        <>
                                            <FileText size={20} />
                                            Load Subjects
                                        </>
                                    )}
                                </button>
                            </div>
                        </div>
                    )
                }

                <div className="section-ge">
                    <h3 className="section-title-ge">Add subjects</h3>
                    <div className="overflow-x-auto">
                        <table className="w-full text-left border-collapse">
                            <thead>
                                <tr className="border-b border-gray-700 text-gray-400">
                                    <th className="p-2">Class</th>
                                    <th className="p-2">Code</th>
                                    <th className="p-2">Subject Name</th>
                                    <th className="p-2 w-16">L</th>
                                    <th className="p-2 w-16">T</th>
                                    <th className="p-2 w-16">P</th>
                                    <th className="p-2 w-16">Total</th>
                                    <th className="p-2 w-16">Action</th>
                                </tr>
                            </thead>
                            <tbody>
                                {subjects.map((subject, index) => {
                                    // Ensure subject is an object to prevent crashes
                                    const subj = typeof subject === 'string'
                                        ? { course_code: "", course_name: subject, L: 0, T: 0, P: 0 }
                                        : (subject || { course_code: "", course_name: "", L: 0, T: 0, P: 0 });

                                    const total = (parseInt(subj.L) || 0) + (parseInt(subj.T) || 0) + (parseInt(subj.P) || 0);
                                    return (
                                        <tr key={index} className="border-b border-gray-800 hover:bg-gray-800/30">
                                            <td className="p-2">
                                                <select
                                                    className="form-select-ge input-item-ge"
                                                    value={subj.class_name || ""}
                                                    onChange={(e) => handleSubjectChange(index, 'class_name', e.target.value)}
                                                >
                                                    <option value="">Select Class</option>
                                                    {classes.filter(c => c.trim() !== "").map((c, i) => (
                                                        <option key={i} value={c}>{c}</option>
                                                    ))}
                                                </select>
                                            </td>
                                            <td className="p-2">
                                                <input
                                                    type="text"
                                                    className="form-input-ge input-item-ge"
                                                    placeholder="Code"
                                                    value={subj.course_code || ""}
                                                    onChange={(e) => handleSubjectChange(index, 'course_code', e.target.value)}
                                                />
                                            </td>
                                            <td className="p-2">
                                                <input
                                                    type="text"
                                                    className="form-input-ge input-item-ge"
                                                    placeholder="Subject Name"
                                                    value={subj.course_name || ""}
                                                    onChange={(e) => handleSubjectChange(index, 'course_name', e.target.value)}
                                                />
                                            </td>
                                            <td className="p-2">
                                                <input
                                                    type="number"
                                                    className="form-input-ge input-item-ge"
                                                    style={{ color: 'white', textAlign: 'center', padding: '0.5rem' }}
                                                    value={subj.L || 0}
                                                    onChange={(e) => handleSubjectChange(index, 'L', e.target.value)}
                                                />
                                            </td>
                                            <td className="p-2">
                                                <input
                                                    type="number"
                                                    className="form-input-ge input-item-ge"
                                                    style={{ color: 'white', textAlign: 'center', padding: '0.5rem' }}
                                                    value={subj.T || 0}
                                                    onChange={(e) => handleSubjectChange(index, 'T', e.target.value)}
                                                />
                                            </td>
                                            <td className="p-2">
                                                <input
                                                    type="number"
                                                    className="form-input-ge input-item-ge"
                                                    style={{ color: 'white', textAlign: 'center', padding: '0.5rem' }}
                                                    value={subj.P || 0}
                                                    onChange={(e) => handleSubjectChange(index, 'P', e.target.value)}
                                                />
                                            </td>
                                            <td className="p-2 font-bold text-center text-gray-300">
                                                {total}
                                            </td>
                                            <td className="p-2 text-center">
                                                <button
                                                    onClick={() => handleDeleteSubject(index)}
                                                    className="text-red-500 hover:text-red-400 p-1"
                                                >
                                                    <Trash2 size={18} />
                                                </button>
                                            </td>
                                        </tr>
                                    );
                                })}
                            </tbody>
                        </table>

                        <button
                            onClick={handleAddSubject}
                            className="add-button-ge mt-4"
                        >
                            <Plus className="icon-ge" />
                            <span>Add one more Subject</span>
                        </button>
                    </div>
                </div>

                <div className="next-button-container-ge">
                    <button
                        className="next-button-ge"
                        onClick={handleNext}
                    >
                        <span>Add Teachers</span>
                        <ArrowBigRight className="arrow-icon-ge" />
                    </button>
                </div>
            </div >
        </div >
    );
}

export default GeneratePage;
