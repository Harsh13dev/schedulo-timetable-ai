import { useNavigate } from "react-router-dom";
import { FileText, Plus } from "lucide-react";
import "./home/style.css"; // Reuse home styles for consistency

function CreateChoice() {
    const navigate = useNavigate();

    return (
        <div style={{
            minHeight: "100vh",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            paddingTop: "80px",
            paddingBottom: "3rem",
        }}>
            <div style={{ display: "flex", flexDirection: "column", alignItems: "center", width: "100%" }}>
                <h1 className="hero-title" style={{ fontSize: "2.8rem", marginBottom: "3rem", textAlign: "center" }}>
                    How would you like to <span className="gradient-text">start?</span>
                </h1>

                <div style={{ display: "flex", gap: "2rem", flexWrap: "wrap", justifyContent: "center" }}>
                    <div style={{ flex: "0 0 auto" }}>
                        <div
                            className="feature-card"
                            style={{ width: "300px", height: "350px" }}
                            onClick={() => navigate("/generate")}
                        >
                            <div className="feature-card-inner">
                                <div className="feature-card-front" style={{ cursor: "pointer" }}>
                                    <div className="feature-icon bg-gradient-to-br from-purple-500 to-pink-500">
                                        <Plus size={40} className="icon-main" />
                                    </div>
                                    <h3 className="feature-title">Start from Scratch</h3>
                                    <p className="feature-description">Create a new timetable by entering all details manually.</p>
                                </div>
                                <div className="feature-card-back">
                                    <div className="feature-icon-large bg-gradient-to-br from-purple-500 to-pink-500">
                                        <Plus size={40} className="icon-large" />
                                    </div>
                                    <h4 className="feature-back-title">Create New</h4>
                                    <p className="feature-back-description">Perfect for first-time users or creating a completely new schedule.</p>
                                </div>
                            </div>
                        </div>
                    </div>

                    <div style={{ flex: "0 0 auto" }}>
                        <div
                            className="feature-card"
                            style={{ width: "300px", height: "350px" }}
                            onClick={() => navigate("/generate?load=resources")}
                        >
                            <div className="feature-card-inner">
                                <div className="feature-card-front" style={{ cursor: "pointer" }}>
                                    <div className="feature-icon bg-gradient-to-br from-blue-500 to-cyan-500">
                                        <FileText size={40} className="icon-main" />
                                    </div>
                                    <h3 className="feature-title">Use Existing Resources</h3>
                                    <p className="feature-description">Use previously saved classes and subjects.</p>
                                </div>
                                <div className="feature-card-back">
                                    <div className="feature-icon-large bg-gradient-to-br from-blue-500 to-cyan-500">
                                        <FileText size={40} className="icon-large" />
                                    </div>
                                    <h4 className="feature-back-title">Existing Data</h4>
                                    <p className="feature-back-description">Populate lists from previous data but configure new schedule details.</p>
                                </div>
                            </div>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
}

export default CreateChoice;
