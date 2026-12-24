-- =============================================================================
-- Fix: OMSU school IDs look like 24-1-02706 (YY-N-NNNNN), not YYYY-NNNNN.
-- Replaces the student ID rule created in the first migration.
-- =============================================================================
alter table public.students drop constraint students_student_id_check;
alter table public.students
  add constraint students_student_id_check check (student_id ~ '^\d{2}-\d-\d{5}$');
