# Stage 2 — Specialties (v4)

**Fixed (CD-1).** `setWorkerSpecialty` writes and validates a closed specialty (`engine/workforce.ts:388-404`), and it is now consumed: `specialtySkillFactor` (`engine/task-assignments.ts:419-429`) feeds `gradeTaskWork` via `specialtyFactor` (`:831-836`) and multiplies performance skill (`:528-536`). `tests/unit/engine/v3-owned-fixes.test.ts:340-377` confirms a stockperson is better at `night_check` and worse at `spray_guard`. The v3 "stored but read by no production logic" finding is closed.

**Still open (CD-6).** Specialty is still absent from observation. Source-verified, runtime not re-probed.
