import { BrowserRouter as Router, Routes, Route } from "react-router-dom";
import { Toaster } from "react-hot-toast";
import { AuthProvider } from "./context/AuthContext";

import Layout from "./components/Layout";
import Chatbot from "./components/Chatbot";

import HomePage from "./pages/home/HomePage";
import LoginPage from "./pages/auth/LoginPage";
import SignupPage from "./pages/auth/SignupPage";
import Dashboard from "./components/Dashboard";
import CreateChoice from "./pages/CreateChoice";
import GeneratePage from "./pages/generate/GeneratePage";
import AddTeacher from "./pages/generate/AddTeacher";
import TimetableDisplay from "./pages/generate/TimetableDisplay";
import EditTimetable from "./pages/generate/components/EditTimetable";
import UploadPage from "./pages/generate/UploadPage";

function App() {
  return (
    <AuthProvider>
      <Router>
        <Toaster
          position="top-right"
          toastOptions={{
            style: {
              background: "rgba(15,23,42,0.95)",
              backdropFilter: "blur(12px)",
              border: "1px solid rgba(99,102,241,0.3)",
              color: "white",
              fontFamily: "Inter, sans-serif",
            },
          }}
        />
        <Chatbot />
        <Routes>
          {/* All routes inside Layout get NavBar + SpaceBackground */}
          <Route element={<Layout />}>
            <Route path="/" element={<HomePage />} />
            <Route path="/login" element={<LoginPage />} />
            <Route path="/signup" element={<SignupPage />} />
            <Route path="/dashboard" element={<Dashboard />} />
            <Route path="/create-choice" element={<CreateChoice />} />
            <Route path="/upload" element={<UploadPage />} />
            <Route path="/generate" element={<GeneratePage />} />
            <Route path="/generate/add-teachers" element={<AddTeacher />} />
            <Route path="/display/:id" element={<TimetableDisplay />} />
            <Route path="/edit-timetable" element={<EditTimetable />} />
          </Route>
        </Routes>
      </Router>
    </AuthProvider>
  );
}

export default App;
