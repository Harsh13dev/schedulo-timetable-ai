from fastapi import FastAPI, UploadFile, File, HTTPException, Body
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
from typing import List, Dict, Any, Optional
import uvicorn
import os
from datetime import datetime
from bson import ObjectId
from dotenv import load_dotenv

# Load env vars
load_dotenv()

# Import models
from models import Resources, FacultyModel, AssignmentModel, ExtractedSyllabus, SyllabusSubject, ClassModel, LabModel, ClassroomModel, BatchModel, UserRegister, UserLogin
from ai_service import AIService
from database import syllabus_collection, timetables_collection, users_collection
from custom_logger import logger
from custom_exception import BaseCustomException, DatabaseError, AuthError, AIServiceError, GeneratorError
from fastapi.responses import JSONResponse
import hashlib
import secrets

app = FastAPI(title="AI Timetable Generator")

# Initialize AI Service
ai_service = AIService()

# Global Custom Exception Handler
@app.exception_handler(BaseCustomException)
async def custom_exception_handler(request, exc: BaseCustomException):
    logger.error("Caught custom exception", error=str(exc))
    status_code = 500
    if isinstance(exc, AuthError): status_code = 401
    elif isinstance(exc, DatabaseError): status_code = 503
    elif isinstance(exc, AIServiceError): status_code = 502
    elif isinstance(exc, GeneratorError): status_code = 400
    return JSONResponse(status_code=status_code, content={"detail": exc.message})

# CORS Setup
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# MongoDB is used instead of in-memory db

@app.get("/")
def read_root():
    return {"message": "AI Timetable Generator API is running"}

# --- Auth Endpoints ---

def hash_password(password: str) -> str:
    """Simple SHA-256 hash with a salt for password storage."""
    salt = "timetable_salt_v1"  # static salt is fine for this project scope
    return hashlib.sha256(f"{salt}{password}".encode()).hexdigest()

@app.post("/auth/register")
async def register_user(data: UserRegister):
    # Check if email already exists
    existing = await users_collection.find_one({"email": data.email.lower().strip()})
    if existing:
        raise HTTPException(status_code=409, detail="An account with this email already exists.")

    hashed_pw = hash_password(data.password)
    user_doc = {
        "name": data.name.strip(),
        "email": data.email.lower().strip(),
        "password": hashed_pw,
        "createdAt": datetime.now().isoformat()
    }
    result = await users_collection.insert_one(user_doc)
    new_id = str(result.inserted_id)
    logger.info("User registered", user_id=new_id, email=user_doc["email"])
    return {"id": new_id, "name": user_doc["name"], "email": user_doc["email"]}

@app.post("/auth/login")
async def login_user(data: UserLogin):
    user = await users_collection.find_one({"email": data.email.lower().strip()})
    if not user:
        raise HTTPException(status_code=401, detail="Invalid email or password.")

    if user["password"] != hash_password(data.password):
        raise HTTPException(status_code=401, detail="Invalid email or password.")

    logger.info("User logged in", email=data.email)
    return {
        "id": str(user["_id"]),
        "name": user["name"],
        "email": user["email"]
    }

@app.get("/auth/me/{user_id}")
async def get_user(user_id: str):
    try:
        user = await users_collection.find_one({"_id": ObjectId(user_id)})
        if not user:
            raise HTTPException(status_code=404, detail="User not found")
        return {"id": str(user["_id"]), "name": user["name"], "email": user["email"]}
    except Exception as e:
        raise DatabaseError("Invalid user ID", original_exception=e, context={"user_id": user_id})




# --- Syllabus Endpoints ---
@app.post("/ai/extract-syllabus")
async def extract_syllabus(class_name: str = Body(...), file: UploadFile = File(...)):
    try:
        logger.info("Receiving file upload", filename=file.filename)
        content = await file.read()
        logger.info("File read complete", size_bytes=len(content))
        extracted_data = await ai_service.extract_syllabus_from_pdf(content, file.filename)
        logger.info("AI Service return success")
        
        # Calculate total hours
        for subject in extracted_data:
            subject['total_hours'] = subject['L'] + subject['T'] + subject['P']
            
        return {"class_name": class_name, "subjects": extracted_data}
    except Exception as e:
        error_msg = str(e)
        if "429" in error_msg or "RESOURCE_EXHAUSTED" in error_msg:
            raise AIServiceError("AI Service Busy/Quota Exceeded. Please try again in 30 seconds.", original_exception=e)
        raise AIServiceError("AI Service request failed", original_exception=e, context={"class_name": class_name, "filename": file.filename})

@app.post("/generate/syllabus")
async def save_syllabus(data: ExtractedSyllabus):
    await syllabus_collection.replace_one({"class_name": data.class_name, "userId": data.userId}, data.dict(), upsert=True)
    return {"message": f"Syllabus for {data.class_name} saved."}

@app.get("/generate/syllabus/{class_name}/{user_id}")
async def get_syllabus(class_name: str, user_id: str):
    data = await syllabus_collection.find_one({"class_name": class_name, "userId": user_id})
    if data:
        return data.get("subjects", [])
    return []

@app.get("/generate/syllabus-classes/{user_id}")
async def get_syllabus_classes(user_id: str):
    # Fetch distinct class names from the syllabus collection
    classes = await syllabus_collection.distinct("class_name", {"userId": user_id})
    return classes

# --- Generator Endpoint ---
from generator import TimetableGenerator

@app.get("/get-timetables/{user_id}")
async def get_timetables(user_id: str):
    timetables = await timetables_collection.find({"userId": user_id}).sort("createdAt", -1).to_list(100)
    for t in timetables:
        t["_id"] = str(t["_id"])
    return timetables

@app.delete("/delete-timetable/{id}")
async def delete_timetable(id: str):
    try:
        result = await timetables_collection.delete_one({"_id": ObjectId(id)})
        if result.deleted_count == 1:
            return {"message": "Timetable deleted."}
        raise HTTPException(status_code=404, detail="Timetable not found")
    except Exception as e:
        raise DatabaseError("Invalid ID format for deletion", original_exception=e, context={"id": id})

@app.get("/get-timetable/{id}")
async def get_timetable(id: str):
    try:
        timetable = await timetables_collection.find_one({"_id": ObjectId(id)})
        if timetable:
            timetable["_id"] = str(timetable["_id"])
            return timetable
        raise HTTPException(status_code=404, detail="Timetable not found")
    except Exception as e:
        raise DatabaseError("Invalid ID format for fetching timetable", original_exception=e, context={"id": id})

# --- Chatbot Endpoint ---
class ChatRequest(BaseModel):
    query: str

@app.post("/ai/chat-timetable")
async def chat_timetable(request: ChatRequest):
    # Construct context from current DB state (using latest for now, or could pass ID)
    # Get latest timetable
    timetable_data = await timetables_collection.find_one(sort=[("createdAt", -1)])
    
    if timetable_data: timetable_data.pop("_id", None)
    
    context = f"Timetable: {timetable_data}"
    response = await ai_service.get_chatbot_response(request.query, context)
    return {"response": response}

# --- New Generate Endpoint ---
class PeriodAssignment(BaseModel):
    class_name: str
    subject: str
    noOfPeriods: int

class TeacherInput(BaseModel):
    name: str
    subjects: List[str]
    mainSubject: str
    labPeriod: Optional[str] = None
    assigned_class: Optional[str] = None
    periods: List[PeriodAssignment]

class GenerateRequest(BaseModel):
    userId: str
    title: Optional[str] = None
    workingDays: int
    periods: int
    classes: List[str]
    rooms: List[str] = [] # User inputs "Classrooms"
    labs: List[str] = []      # User inputs "Labs"
    batches: List[str] = []   # Added batches support
    subjects: List[SyllabusSubject]
    teachers: List[TeacherInput]

@app.post("/generate")
async def generate_timetable_endpoint(request: GenerateRequest):
    try:
        # 1. Create Resources
        classes_objs = [ClassModel(id=c, name=c) for c in request.classes]
        
        # Use provided rooms or default
        user_rooms = request.rooms if request.rooms else [f"Room {c}" for c in request.classes]
        user_labs = request.labs if request.labs else [f"Lab {i+1}" for i in range(3)] # Default 3 labs if none provided?
        user_batches = request.batches if hasattr(request, 'batches') and request.batches else ["B1", "B2"]

        # Assign a default classroom to each class
        # Strategy: One-to-one if enough rooms, else Cycle.
        class_room_map = {}
        for i, c in enumerate(request.classes):
            if user_rooms:
                class_room_map[c] = user_rooms[i % len(user_rooms)]
            else:
                class_room_map[c] = f"Room {c}" # Fallback

        classrooms_objs = [ClassroomModel(id=r, name=r) for r in user_rooms]
        # Ensure fallback rooms exist if used
        for r in class_room_map.values():
            if r not in user_rooms:
                classrooms_objs.append(ClassroomModel(id=r, name=r))
        
        labs_objs = [LabModel(id=l, name=l) for l in user_labs]
        batches_objs = [BatchModel(id=b, name=b) for b in user_batches] 

        resources = Resources(
            classes=classes_objs,
            labs=labs_objs,
            classrooms=classrooms_objs,
            batches=batches_objs,
            days_per_week=request.workingDays,
            periods_per_day=request.periods
        )

        # Create subject lookup for type detection
        subject_info = {}
        for s in request.subjects:
            subject_info[s.course_code] = s
            subject_info[s.course_name] = s

        logger.debug("Generating timetable", classes=request.classes, user_rooms=user_rooms, class_room_map=class_room_map)

        # 2. Create Assignments
        assignments = []
        assign_id_counter = 1
        
        # Round-robin counter for labs
        lab_cycle = 0

        # Accumulator for Practical Assignments to automatically distribute to batches
        practical_accumulator = {} # (class_name, subject) -> {'req_P': int, 'chunks': []}

        for teacher in request.teachers:
            for p in teacher.periods:
                if p.noOfPeriods > 0:
                    # Type Detection
                    a_type = 'L'
                    subj_data = subject_info.get(p.subject)
                    req_P = 0
                    if subj_data:
                        if subj_data.P > 0 and subj_data.L == 0: a_type = 'P'
                        elif subj_data.P > 0 and p.noOfPeriods == subj_data.P: a_type = 'P'
                        req_P = subj_data.P
                    
                    name_lower = p.subject.lower()
                    if "lab" in name_lower or "practice" in name_lower or "project" in name_lower or "seminar" in name_lower:
                        a_type = 'P'
                        if req_P == 0 and subj_data: req_P = subj_data.P
                    
                    r_id = class_room_map.get(p.class_name)
                    if not r_id:
                        logger.warning("No room found for class", class_name=p.class_name, available_keys=list(class_room_map.keys()))

                    # Room Assignment & Batching
                    if a_type == 'P':
                        if user_labs:
                            assigned_lab = user_labs[lab_cycle % len(user_labs)]
                            lab_cycle += 1
                        else:
                            assigned_lab = f"Lab {p.subject}" # Fallback
                        
                        key = (p.class_name, p.subject)
                        if key not in practical_accumulator:
                            practical_accumulator[key] = {'req_P': req_P, 'chunks': []}
                        
                        practical_accumulator[key]['chunks'].append({
                            'faculty_id': teacher.name,
                            'hours': p.noOfPeriods,
                            'lab_id': assigned_lab
                        })
                    else:
                        assign = AssignmentModel(
                            id=f"assign_{assign_id_counter}",
                            faculty_id=teacher.name,
                            subject_code=p.subject,
                            class_name=p.class_name,
                            type=a_type,
                            hours=p.noOfPeriods,
                            batch_ids=[],
                            lab_id=None,
                            room_id=r_id
                        )
                        assignments.append(assign)
                        assign_id_counter += 1

        # Process automatic batch assignments
        for (class_name, subject), data in practical_accumulator.items():
            req_P = data['req_P']
            chunks = data['chunks']
            
            total_chunk_hours = sum(c['hours'] for c in chunks)
            needed_hours = req_P * len(user_batches) if req_P > 0 else 0
            
            # If req_P is 0 but it's a lab, estimate required P per batch
            if req_P == 0:
                req_P = max(2, total_chunk_hours // len(user_batches)) if user_batches else total_chunk_hours
                needed_hours = req_P * len(user_batches)

            # If user provided fewer hours than total needed (e.g. 1 teacher taking all batches for P hours each)
            # -> duplicate chunks across batches
            if 0 < total_chunk_hours < needed_hours:
                for batch in user_batches:
                    for chunk in chunks:
                        if chunk['hours'] > 0:
                            assign = AssignmentModel(
                                id=f"assign_{assign_id_counter}",
                                faculty_id=chunk['faculty_id'],
                                subject_code=subject,
                                class_name=class_name,
                                type='P',
                                hours=chunk['hours'], # Duplicate original hours per batch
                                batch_ids=[batch],
                                lab_id=chunk['lab_id'],
                                room_id=class_room_map.get(class_name)
                            )
                            assignments.append(assign)
                            assign_id_counter += 1
            else:
                # Sequential distribution (e.g. multiple teachers, or one teacher with large enough load)
                for batch in user_batches:
                    batch_needed = req_P
                    for chunk in chunks:
                        if batch_needed <= 0:
                            break
                        if chunk['hours'] > 0:
                            alloc = min(batch_needed, chunk['hours'])
                            assign = AssignmentModel(
                                id=f"assign_{assign_id_counter}",
                                faculty_id=chunk['faculty_id'],
                                subject_code=subject,
                                class_name=class_name,
                                type='P',
                                hours=alloc,
                                batch_ids=[batch],
                                lab_id=chunk['lab_id'],
                                room_id=class_room_map.get(class_name)
                            )
                            assignments.append(assign)
                            assign_id_counter += 1
                            
                            chunk['hours'] -= alloc
                            batch_needed -= alloc
                
                # Assign any leftover hours blindly
                for chunk in chunks:
                    if chunk['hours'] > 0:
                         assign = AssignmentModel(
                             id=f"assign_{assign_id_counter}_leftover",
                             faculty_id=chunk['faculty_id'],
                             subject_code=subject,
                             class_name=class_name,
                             type='P',
                             hours=chunk['hours'],
                             batch_ids=[user_batches[0]] if user_batches else [], 
                             lab_id=chunk['lab_id'],
                             room_id=class_room_map.get(class_name)
                         )
                         assignments.append(assign)
                         assign_id_counter += 1

        # 3. Run Generator
        generator = TimetableGenerator(resources, assignments)
        timetable = generator.generate()

        if not timetable:
             return {
                "status": "INFEASIBLE",
                "message": "Could not generate a feasible timetable with the given constraints.",
                "error_type": "CONSTRAINT_SATISFACTION_ERROR"
            }

        # 4. Format Response
        # Initialize matrices
        # We use objects now instead of strings for detailed display
        # Structure: { "subject": str, "faculty": str, "room": str, "batch": str, "type": str }
        
        class_timetable = {c: [[None for _ in range(request.periods)] for _ in range(request.workingDays)] for c in request.classes}
        teacher_timetable = {t.name: [[None for _ in range(request.periods)] for _ in range(request.workingDays)] for t in request.teachers}
        
        # Infer labs and classrooms from resources or assignments
        # We need to know all labs and classrooms to create their matrices
        # We can collect them from the generated slots
        all_rooms = set()
        for slot in timetable.slots:
            if slot.room and slot.room != "TBD":
                all_rooms.add(slot.room)
        
        # Separate Labs and Classrooms if possible. 
        # For now, we'll just have "Room Timetables" (which covers both) or try to distinguish.
        # The user asked for "Classroom" and "Lab" separately.
        # We can try to guess based on names or just put them all in "room_timetable" and let frontend filter?
        # Or we can just create two dicts if we know which is which.
        # In our models, we have `classrooms` and `labs` lists in resources.
        
        lab_ids = {l.name for l in resources.labs}
        classroom_ids = {c.name for c in resources.classrooms}
        
        # Also add any rooms found in slots that weren't in resources (dynamic)
        for r in all_rooms:
            if "Lab" in r or "lab" in r: # Heuristic if not in defined labs
                lab_ids.add(r)
            else:
                classroom_ids.add(r)

        lab_timetable = {l: [[None for _ in range(request.periods)] for _ in range(request.workingDays)] for l in lab_ids}
        classroom_timetable = {c: [[None for _ in range(request.periods)] for _ in range(request.workingDays)] for c in classroom_ids}

        for slot in timetable.slots:
            d = int(slot.day)
            p = slot.period - 1 # 0-indexed
            
            if 0 <= d < request.workingDays and 0 <= p < request.periods:
                # Common data object
                cell_data = {
                    "subject": slot.subject,
                    "faculty": slot.faculty,
                    "room": slot.room,
                    "batch": slot.batch,
                    "class_name": slot.class_name
                }

                # Update Class Timetable
                if slot.class_name in class_timetable:
                    # For parallel batches, we might have multiple entries for the same slot.
                    # If it's already occupied (by another batch), we should append or merge.
                    # Current frontend might expect a single object.
                    # Let's store a list of objects if multiple, or just a string representation for now?
                    # User wants "Batch" mentioned.
                    # If it's a practical with multiple batches, the slot.batch will be "B1" or "B1,B2".
                    
                    existing = class_timetable[slot.class_name][d][p]
                    if existing:
                        # Append to existing (e.g. parallel practicals)
                        # We'll make it a list of items if it's not already
                        if isinstance(existing, list):
                            existing.append(cell_data)
                        else:
                            class_timetable[slot.class_name][d][p] = [existing, cell_data]
                    else:
                        class_timetable[slot.class_name][d][p] = cell_data
                
                # Update Teacher Timetable
                if slot.faculty in teacher_timetable:
                    teacher_timetable[slot.faculty][d][p] = cell_data

                # Update Lab/Classroom Timetable
                if slot.room and slot.room != "TBD":
                    if slot.room in lab_timetable:
                        lab_timetable[slot.room][d][p] = cell_data
                    elif slot.room in classroom_timetable:
                        classroom_timetable[slot.room][d][p] = cell_data
                    else:
                        # Fallback: add to classroom if not found (dynamic rooms)
                        if slot.room not in classroom_timetable:
                             classroom_timetable[slot.room] = [[None for _ in range(request.periods)] for _ in range(request.workingDays)]
                        classroom_timetable[slot.room][d][p] = cell_data

        # Save to DB
        timetable_doc = timetable.dict()
        timetable_doc["title"] = request.title or f"Timetable {datetime.now().strftime('%Y-%m-%d %H:%M')}"
        timetable_doc["createdAt"] = datetime.now().isoformat()
        
        timetable_doc["teacherData"] = [t.dict() for t in request.teachers]
        timetable_doc["classes"] = request.classes
        timetable_doc["subjects"] = [s.dict() for s in request.subjects]
        timetable_doc["workingDays"] = request.workingDays
        timetable_doc["periods"] = request.periods
        timetable_doc["userId"] = request.userId

        timetable_doc["labs"] = request.labs
        timetable_doc["classrooms"] = request.rooms
        timetable_doc["batches"] = request.batches
        
        # Save matrices
        timetable_doc["class_timetable"] = class_timetable
        timetable_doc["teacher_timetable"] = teacher_timetable
        timetable_doc["lab_timetable"] = lab_timetable
        timetable_doc["classroom_timetable"] = classroom_timetable

        result = await timetables_collection.insert_one(timetable_doc)
        new_id = str(result.inserted_id)
        
        return {
            "status": "SUCCESS",
            "_id": new_id,
            "class_timetable": class_timetable,
            "teacher_timetable": teacher_timetable,
            "lab_timetable": lab_timetable,
            "classroom_timetable": classroom_timetable,
            "teacherData": [t.dict() for t in request.teachers],
            "classes": request.classes,
            "subjects": request.subjects,
            "labs": request.labs,
            "classrooms": request.rooms,
            "batches": request.batches,
            "workingDays": request.workingDays,
            "periods": request.periods,
            "title": request.title
        }

    except Exception as e:
        raise GeneratorError("Failed to generate timetable", original_exception=e, context={"userId": request.userId, "classes": request.classes})

if __name__ == "__main__":
    uvicorn.run("server:app", host="0.0.0.0", port=8000, reload=True)
