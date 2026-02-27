# Timetable Generation Constraints & Logic

This document outlines the constraints and logic used by the AI Timetable Generator (powered by Google OR-Tools CP-SAT).

## 1. Hard Constraints (Non-negotiable)
These constraints MUST be satisfied for a timetable to be considered valid. If any of these cannot be met, the generator will return an "Infeasible" status.

| # | Constraint | Description | Status | Implementation Detail |
|---|---|---|---|---|
| **1** | **Faculty No Overlap** | One faculty cannot teach two groups (division/batch) at the same time. | ✅ **Implemented** | `sum(active_vars_for_faculty) <= 1` per slot. |
| **2** | **Room/Lab No Double Booking** | One room or lab can be used by only one batch/class at a time. | ✅ **Implemented** | `sum(active_vars_for_room) <= 1` per slot. |
| **3** | **Exact Weekly Load** | Each subject must be scheduled exactly for its specified hours (L/T/P). | ✅ **Implemented** | `sum(all_slots) == required_hours`. |
| **4** | **Practicals = 2 Consecutive Periods** | Practical sessions (2+ hours) must occupy consecutive periods. | ✅ **Implemented** | Uses `start` variables and duration logic to force contiguous blocks. |
| **5** | **Parallel Practical Rule** | If one batch of a division has a practical, ALL other batches must also have practicals simultaneously. | ✅ **Implemented** | `is_practical_slot` variable forces synchronization across batches. |
| **6** | **No Consecutive Lectures** | A faculty cannot take two lectures of the same subject back-to-back for the same division. | ✅ **Implemented** | Covered by Constraint #7. |
| **7** | **Max 1 Lecture Per Day** | A teacher can take **only one lecture** of a particular subject for a particular division per day. | ✅ **Implemented** | `sum(daily_lectures_for_subject) <= 1`. |
| **8** | **Division No Overlap** | A division cannot have two classes (Lecture or Practical) in the same period. | ✅ **Implemented** | `sum(active_vars_for_class) <= 1` (with special handling for parallel batches). |
| **9** | **Subject-Faculty Binding** | Only the assigned faculty can teach a subject. | ✅ **Implemented** | Enforced by input data structure (assignments are pre-bound). |

## 2. Soft Constraints (Optimization Objectives)
These constraints are highly preferred but can be violated if necessary to find a solution. The solver tries to minimize the penalty score associated with violating these.

| # | Constraint | Description | Status | Implementation Detail |
|---|---|---|---|---|
| **10** | **Spread Theory Lectures** | Spread lectures evenly across the week. | ⚠️ **Partial** | "Max 1 per day" (Hard #7) ensures they are on different days, preventing clumping. |
| **11** | **Avoid 3 Practical Blocks** | Avoid having more than 2 practical sessions (4+ hours) in a single day for a division. | ❌ **Pending** | Not currently implemented to prioritize solver performance. |
| **12** | **Balance Faculty Load** | Balance daily load for faculty (e.g., avoid 6 periods on Monday, 0 on Tuesday). | ✅ **Implemented** | Minimize sum of squares of daily hours. |
| **13** | **Avoid Last Period Theory** | Avoid scheduling theory lectures in the last period of the day. | ✅ **Implemented** | Penalizes assignments where `period == last_period` and `type == 'L'`. |

## 3. Technology Stack
- **Solver**: Google OR-Tools (CP-SAT)
- **Language**: Python 3.x
- **Backend Framework**: FastAPI

## 4. Data Models
- **Resources**: Classes, Labs, Classrooms, Batches.
- **Assignments**: Defined tasks (Lecture/Practical) linking Faculty, Subject, Class, and Duration.
- **Slots**: The atomic unit of the timetable (Day, Period, Class, Subject, Faculty, Room).
