from ortools.sat.python import cp_model
from models import Resources, AssignmentModel, GeneratedTimetable, TimetableSlot
from typing import List, Dict, Tuple
from custom_logger import logger

class TimetableGenerator:
    def __init__(self, resources: Resources, assignments: List[AssignmentModel]):
        self.resources = resources
        self.original_assignments = assignments
        self.model = cp_model.CpModel()
        self.solver = cp_model.CpSolver()
        
        # Dimensions
        self.num_days = resources.days_per_week
        self.num_periods = resources.periods_per_day
        
        # Preprocess Assignments (Handle Blocks)
        self.processed_assignments = []
        self._preprocess_assignments()

        # Variables
        # (assign_idx, day, period) -> BoolVar (Is Active)
        self.vars = {} 
        # (assign_idx, day, period) -> BoolVar (Starts Here - for blocks)
        self.starts = {}

    def _preprocess_assignments(self):
        """
        Splits assignments into schedulable units.
        - Practicals (P) with hours >= 2 are split into 2-hour blocks.
        - Lectures (L) are kept as 1-hour units (or whatever hours they have, usually scheduled individually).
        """
        for a in self.original_assignments:
            if a.type in ['P', 'T'] and a.hours >= 2:
                # Assume 2-hour blocks
                num_blocks = a.hours // 2
                for i in range(num_blocks):
                    self.processed_assignments.append({
                        'original': a,
                        'id': f"{a.id}_b{i}",
                        'duration': 2,
                        'type': a.type,
                        'class_name': a.class_name,
                        'faculty_id': a.faculty_id,
                        'batch_ids': a.batch_ids,
                        'lab_id': a.lab_id,
                        'room_id': a.room_id, # Added field
                        'subject_code': a.subject_code
                    })
                # Handle remaining hours? (e.g. 3 hours -> 1 block + 1 single)
                if a.hours % 2 != 0:
                     self.processed_assignments.append({
                        'original': a,
                        'id': f"{a.id}_rem",
                        'duration': 1,
                        'type': a.type,
                        'class_name': a.class_name,
                        'faculty_id': a.faculty_id,
                        'batch_ids': a.batch_ids,
                        'lab_id': a.lab_id,
                        'room_id': a.room_id, # Added field
                        'subject_code': a.subject_code
                    })
            elif a.type == 'L':
                # Schedule each hour individually
                for i in range(a.hours):
                    self.processed_assignments.append({
                        'original': a,
                        'id': f"{a.id}_h{i}",
                        'duration': 1,
                        'type': 'L',
                        'class_name': a.class_name,
                        'faculty_id': a.faculty_id,
                        'batch_ids': [], # Lectures affect whole class
                        'lab_id': None,
                        'room_id': a.room_id, # FIX: Added field so theory lectures get a classroom
                        'subject_code': a.subject_code
                    })
            else:
                 # Fallback for other types or small P/T
                 for i in range(a.hours):
                    self.processed_assignments.append({
                        'original': a,
                        'id': f"{a.id}_h{i}",
                        'duration': 1,
                        'type': a.type,
                        'class_name': a.class_name,
                        'faculty_id': a.faculty_id,
                        'batch_ids': a.batch_ids,
                        'lab_id': a.lab_id,
                        'room_id': a.room_id, # Added field
                        'subject_code': a.subject_code
                    })

    def generate(self):
        # 1. Create Variables
        for idx, p_assign in enumerate(self.processed_assignments):
            duration = p_assign['duration']
            
            # Active Variables
            for d in range(self.num_days):
                for p in range(self.num_periods):
                    self.vars[(idx, d, p)] = self.model.NewBoolVar(f'active_{idx}_{d}_{p}')
            
            # Start Variables (for blocks)
            if duration > 1:
                # Can only start if there's enough room
                for d in range(self.num_days):
                    for p in range(self.num_periods - duration + 1):
                        self.starts[(idx, d, p)] = self.model.NewBoolVar(f'start_{idx}_{d}_{p}')
                
                # Constraint: Must start exactly once
                self.model.Add(sum(self.starts[(idx, d, p)] 
                                   for d in range(self.num_days) 
                                   for p in range(self.num_periods - duration + 1)) == 1)
                
                # Link Start to Active
                for d in range(self.num_days):
                    for p in range(self.num_periods):
                        # Active at p if started at k where p-duration+1 <= k <= p
                        possible_starts = []
                        for k in range(max(0, p - duration + 1), p + 1):
                            if (idx, d, k) in self.starts:
                                possible_starts.append(self.starts[(idx, d, k)])
                        
                        if possible_starts:
                            self.model.Add(self.vars[(idx, d, p)] == sum(possible_starts))
                        else:
                            self.model.Add(self.vars[(idx, d, p)] == 0)
            else:
                # Duration 1: Must be active exactly once
                self.model.Add(sum(self.vars[(idx, d, p)] 
                                   for d in range(self.num_days) 
                                   for p in range(self.num_periods)) == 1)

        # 2. Constraints

        # C1: Teacher Availability
        # Group by faculty
        faculty_map = {}
        for idx, p_assign in enumerate(self.processed_assignments):
            fid = p_assign['faculty_id']
            if fid not in faculty_map: faculty_map[fid] = []
            faculty_map[fid].append(idx)
        
        for fid, indices in faculty_map.items():
            for d in range(self.num_days):
                for p in range(self.num_periods):
                    self.model.Add(sum(self.vars[(idx, d, p)] for idx in indices) <= 1)

        # C2: Class Availability & Parallel Batches
        # Group by Class
        class_map = {}
        for idx, p_assign in enumerate(self.processed_assignments):
            cname = p_assign['class_name']
            if cname not in class_map: class_map[cname] = []
            class_map[cname].append(idx)

        for cname, indices in class_map.items():
            # Identify Batches involved in this class
            # We need to know all batches for this class. 
            # We can infer from assignments or use resources if available (passed in init).
            # Let's infer from assignments for now to be safe.
            batches_in_class = set()
            for idx in indices:
                batches_in_class.update(self.processed_assignments[idx]['batch_ids'])
            
            # If no batches (only lectures), treat as single resource.
            
            for d in range(self.num_days):
                for p in range(self.num_periods):
                    # 1. Lectures (Type L) - No overlap with anything else for this class
                    lectures = [idx for idx in indices if self.processed_assignments[idx]['type'] == 'L']
                    lecture_active = sum(self.vars[(idx, d, p)] for idx in lectures)
                    self.model.Add(lecture_active <= 1)
                    
                    # 2. Parallel Batches (Type P/T)
                    # Logic: If it's a "Practical Slot", ALL batches must be busy.
                    # If it's a "Lecture Slot", NO batches can be busy (handled by conflict below).
                    
                    practicals = [idx for idx in indices if self.processed_assignments[idx]['type'] in ['P', 'T']]
                    
                    if practicals and batches_in_class:
                        # Create a variable "is_practical_slot" for this class/day/period
                        is_practical_slot = self.model.NewBoolVar(f'is_prac_{cname}_{d}_{p}')
                        
                        # If Lecture is active, Practical Slot must be false, and vice versa.
                        # Since lecture_active is sum(lectures) and <= 1, we can treat it as a term.
                        self.model.Add(is_practical_slot + lecture_active <= 1)

                        # For EACH batch, sum(practicals for this batch) == is_practical_slot
                        for batch_id in batches_in_class:
                            batch_practicals = [idx for idx in practicals if batch_id in self.processed_assignments[idx]['batch_ids']]
                            self.model.Add(sum(self.vars[(idx, d, p)] for idx in batch_practicals) == is_practical_slot)
                            
                        # This forces synchronization:
                        # If is_practical_slot is 1 -> All batches have 1 practical.
                        # If is_practical_slot is 0 -> All batches have 0 practicals.
                    else:
                        # No batches involved (Batchless Practical or just Lectures)
                        # If there are practicals (type P) but no batches, they behave like Lectures (Class-wide).
                        # We must ensure they don't overlap with Lectures or each other.
                        
                        # Current `lecture_active` only counts 'L'.
                        # If we have batchless 'P', we should add them to conflict check.
                        
                        batchless_practicals = [idx for idx in practicals if not self.processed_assignments[idx]['batch_ids']]
                        
                        if batchless_practicals:
                            # Sum of all batchless practical activitities
                            batchless_p_active = sum(self.vars[(idx, d, p)] for idx in batchless_practicals)
                            
                            # Conflict: Lecture + BatchlessPractical <= 1
                            self.model.Add(lecture_active + batchless_p_active <= 1)

        # C3: Room Conflicts
        room_map = {}
        for idx, p_assign in enumerate(self.processed_assignments):
            rid = p_assign['lab_id']
            if rid:
                if rid not in room_map: room_map[rid] = []
                room_map[rid].append(idx)
        
        for rid, indices in room_map.items():
            for d in range(self.num_days):
                for p in range(self.num_periods):
                    self.model.Add(sum(self.vars[(idx, d, p)] for idx in indices) <= 1)

        # --- NEW CONSTRAINTS ---

        # C4: Hard Constraint 7 - Max 1 Lecture Per Day Per Subject Per Division Per Teacher
        # Also covers C6 (No Consecutive Lectures) implicitly
        # Group by (class_name, subject_code, faculty_id) for Lectures
        subject_daily_map = {}
        for idx, p_assign in enumerate(self.processed_assignments):
            if p_assign['type'] == 'L':
                key = (p_assign['class_name'], p_assign['subject_code'], p_assign['faculty_id'])
                if key not in subject_daily_map: subject_daily_map[key] = []
                subject_daily_map[key].append(idx)
        
        for key, indices in subject_daily_map.items():
            for d in range(self.num_days):
                # Sum of active variables for this subject on day d must be <= 1
                # Since lectures are duration 1, we just sum active vars across all periods
                self.model.Add(sum(self.vars[(idx, d, p)] for idx in indices for p in range(self.num_periods)) <= 1)

        # --- SOFT CONSTRAINTS ---
        # We use a weighted sum of penalties to minimize
        penalties = []

        # S1: Spread Theory Lectures (Constraint 10)
        # We want to avoid having 0 lectures on a day if possible, or rather, penalize "clumping" is already handled by C4.
        # But C4 only says max 1. It doesn't say "spread them out".
        # If we have 3 lectures, C4 ensures they are on 3 different days.
        # So "Spread" is largely covered by C4 for typical loads (3-4 lectures/week).
        # We can add a small penalty for having lectures on consecutive days if we wanted "even spacing", 
        # but "Max 1 per day" is usually sufficient for "Spread".
        # Let's add a penalty for empty days between lectures? No, that's too complex.
        # Let's stick to C4 as the primary mechanism for spreading.

        # S2: Avoid 3 Practical Blocks in one day for a division (Constraint 11)
        # We already identified practical slots per class: `is_practical_slot` (we need to capture it if we want to use it)
        # Since we didn't store `is_practical_slot` in a globally accessible way in the loop above, we reconstruct the logic or iterate differently.
        # Let's iterate by class again.
        
        for cname, indices in class_map.items():
            # Identify practical assignments for this class
            practicals = [idx for idx in indices if self.processed_assignments[idx]['type'] in ['P', 'T']]
            
            if practicals:
                for d in range(self.num_days):
                    # Count how many practical *slots* are active on this day
                    # A practical block (duration 2) counts as 1 "session".
                    # We can use the 'starts' variable if duration > 1.
                    
                    daily_practical_starts = []
                    for idx in practicals:
                        if self.processed_assignments[idx]['duration'] > 1:
                            # It has start vars
                            for p in range(self.num_periods - self.processed_assignments[idx]['duration'] + 1):
                                if (idx, d, p) in self.starts:
                                    daily_practical_starts.append(self.starts[(idx, d, p)])
                        else:
                            # Duration 1, treat as start at each period (if active)
                             for p in range(self.num_periods):
                                daily_practical_starts.append(self.vars[(idx, d, p)])

                    # We want to minimize cases where sum(daily_practical_starts) >= 3
                    # But wait, "3 practical blocks" means 3 *sessions*.
                    # If we have 3 practicals, that's 6 hours. That's a lot.
                    # Let's penalize if sum > 2.
                    
                    # Create a var for "too many practicals"
                    # This is getting complex for a soft constraint. 
                    # Simpler: Just add sum(daily_practical_starts) to the penalty with a weight?
                    # No, we want to penalize HIGH numbers.
                    # Let's just add a penalty for EACH practical start, weighted by day load?
                    # Actually, let's just penalize the 3rd practical heavily.
                    # Since this is CP-SAT, we can just minimize the sum of squares? No, linear only.
                    
                    # Let's try a simpler soft constraint:
                    # Penalize having ANY practicals on the same day? No.
                    
                    # Let's skip S2 for now if it requires complex auxiliary variables, 
                    # or implement a simple version: Penalize total practical hours > 4 on a day.
                    pass

        # S3: Avoid Theory in Last Period (Constraint 13)
        last_period = self.num_periods - 1
        for idx, p_assign in enumerate(self.processed_assignments):
            if p_assign['type'] == 'L':
                for d in range(self.num_days):
                    # If active in last period, add penalty
                    penalties.append(self.vars[(idx, d, last_period)])

        # S4: Balance Daily Load for Faculty (Constraint 12)
        # We want to minimize variance of hours per day.
        # Approach: Minimize sum of squares of daily hours.
        # This penalizes peaks more than linear sum.
        # e.g. 4+0=4, 4^2+0^2=16.  2+2=4, 2^2+2^2=8. Reference: Balanced is better.
        
        for fid, indices in faculty_map.items():
            for d in range(self.num_days):
                # Calculate total hours for this faculty on this day
                # Only counting Lectures (L) and Practicals (P/T)
                # Note: For P/T blocks (duration > 1), we need to account for all occupied periods.
                
                daily_hours_expr = []
                for idx in indices:
                    p_assign = self.processed_assignments[idx]
                    duration = p_assign['duration']
                    
                    if duration > 1:
                        # For blocks, we need to know if it's active in ANY period of the day
                        # A block contributes `duration` hours to the day if it starts on that day.
                         for p in range(self.num_periods - duration + 1):
                            if (idx, d, p) in self.starts:
                                daily_hours_expr.append(self.starts[(idx, d, p)] * duration)
                    else:
                        # For single slots
                        for p in range(self.num_periods):
                            daily_hours_expr.append(self.vars[(idx, d, p)])
                            
                # Create a variable for daily load
                daily_load = self.model.NewIntVar(0, self.num_periods, f'load_{fid}_{d}')
                self.model.Add(daily_load == sum(daily_hours_expr))
                
                # Add square of load to penalties (Soft Constraint)
                # We need to linearize square? Or use AddMultiplicationEquality?
                # CP-SAT supports minimizing squares directly in objective if we map it properly?
                # Actually, `AddMultiplicationEquality` works for z = x * y.
                # squared_load = self.model.NewIntVar(0, self.num_periods**2, f'sq_load_{fid}_{d}')
                # self.model.AddMultiplicationEquality(squared_load, [daily_load, daily_load])
                # penalties.append(squared_load)
                
                # Simpler approach if speed is concern: Penalize if load > 4
                # But user asked for "Load Balancing". Sum of squares is standard.
                squared_load = self.model.NewIntVar(0, self.num_periods**2, f'sq_load_{fid}_{d}')
                self.model.AddMultiplicationEquality(squared_load, [daily_load, daily_load])
                penalties.append(squared_load)

        # Minimize Penalties
        if penalties:
            self.model.Minimize(sum(penalties))

        # 3. Solve
        status = self.solver.Solve(self.model)
        
        if status == cp_model.OPTIMAL or status == cp_model.FEASIBLE:
            return self._build_timetable()
        else:
            return None

    def _build_timetable(self) -> GeneratedTimetable:
        slots = []
        warnings = []
        
        # Track faculty daily loads for warnings
        faculty_daily_loads = {} # fid -> day -> hours

        for idx, p_assign in enumerate(self.processed_assignments):
            duration = p_assign['duration']
            fid = p_assign['faculty_id']
            
            for d in range(self.num_days):
                for p in range(self.num_periods):
                    if self.solver.Value(self.vars[(idx, d, p)]):
                        # Add to slots
                        slots.append(TimetableSlot(
                            day=str(d),
                            period=p + 1,
                            class_name=p_assign['class_name'],
                            subject=p_assign['subject_code'],
                            faculty=fid,
                            room=p_assign['lab_id'] if p_assign.get('lab_id') else (p_assign['room_id'] if p_assign.get('room_id') else "TBD"),
                            batch=",".join(p_assign['batch_ids']) if p_assign['batch_ids'] else None
                        ))
                        
                        # Track loads (only count once per slot)
                        if fid not in faculty_daily_loads: faculty_daily_loads[fid] = {}
                        faculty_daily_loads[fid][d] = faculty_daily_loads[fid].get(d, 0) + 1

        # Generate Warnings
        days = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat']
        for fid, loads in faculty_daily_loads.items():
            for d, hours in loads.items():
                if hours > 4:
                    day_name = days[d] if d < len(days) else f"Day {d+1}"
                    warnings.append(f"Faculty High Load: {fid} has {hours} hours on {day_name}.")
                    
        return GeneratedTimetable(slots=slots, warnings=warnings)
