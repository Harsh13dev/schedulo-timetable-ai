from pydantic import BaseModel
from typing import List, Optional, Dict

# --- Resource Models ---
class ClassModel(BaseModel):
    id: str
    name: str  # e.g., "FE", "SE"

class LabModel(BaseModel):
    id: str
    name: str # e.g., "OS Lab"

class ClassroomModel(BaseModel):
    id: str
    name: str # e.g., "C1"
    is_lab: bool = False

class BatchModel(BaseModel):
    id: str
    name: str # e.g., "B1"

class Resources(BaseModel):
    classes: List[ClassModel]
    labs: List[LabModel]
    classrooms: List[ClassroomModel]
    batches: List[BatchModel]
    days_per_week: int = 5
    periods_per_day: int = 8

# --- Syllabus Extraction Models ---
class SyllabusSubject(BaseModel):
    course_code: str
    course_name: str
    L: int
    T: int
    P: int
    total_hours: int

class ExtractedSyllabus(BaseModel):
    userId: str
    class_name: str
    subjects: List[SyllabusSubject]

# --- Faculty & Assignment Models ---
class FacultyModel(BaseModel):
    id: str
    name: str
    email: Optional[str] = None

class AssignmentModel(BaseModel):
    id: str
    faculty_id: str
    subject_code: str
    class_name: str
    type: str # "L", "P", "T"
    hours: int
    batch_ids: List[str] = [] # For P/T
    lab_id: Optional[str] = None # For P/T (Special Resource)
    room_id: Optional[str] = None # For L (Default Classroom)

# --- Timetable Models ---
class TimetableSlot(BaseModel):
    day: str
    period: int
    class_name: str
    subject: str
    faculty: str
    room: str
    batch: Optional[str] = None

class GeneratedTimetable(BaseModel):
    title: Optional[str] = None
    createdAt: Optional[str] = None # ISO format datetime
    slots: List[TimetableSlot]
    warnings: List[str] = []

# --- Auth Models ---
class UserRegister(BaseModel):
    name: str
    email: str
    password: str  # will be hashed before storing

class UserLogin(BaseModel):
    email: str
    password: str

class UserResponse(BaseModel):
    id: str
    name: str
    email: str
