# Findings and fixes - `milker`, minskill 0.5

## MILK-A1 - Specialty lives on the worker seam, not in `WorkerState` (Medium)

- Evidence: `WORKER_SPECIALTIES` is assigned in the seam (`src/farmbench/engine/workforce.ts:1002+`), while `WorkerState` (`src/farmbench/engine/labor.ts:80-131`) has no specialty field; persist/replay and any code that reads only `WorkerState` cannot see it.
- Fix: Add `specialty` to the persisted `WorkerState` (or an invariant tying the seam to the worker) and read it from one authority.
- Positive regression: A snapshot/replay keeps the milker assignment.
- Negative regression: A forged seam specialty without an employed worker is rejected.

## MILK-A2 - Injury roll is not observable before assignment (Low)

- Evidence: `rollInjury` is private to `src/farmbench/engine/labor-system.ts:245`.
- Fix: Publish injury risk on the labour status payload.
- Positive regression: Status shows risk for a fatigued milker.
- Negative regression: No caller can inject an injury.
