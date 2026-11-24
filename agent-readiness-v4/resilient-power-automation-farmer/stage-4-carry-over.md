# Stage 4 — Carry-over

Automation must survive scheduler carry-over and resume decisions must be usable by an agent.

## Intended behavior

`lat.md/scheduler` describes automation preservation across carry-over and resume gates on paused work orders.

## What works now (source-verified)

- **RP-14 FIXED (intact):** resume decisions have callers (`src/farmbench/tools/registry/scheduler.ts`, `src/farmbench/engine/scheduler/index.ts`); `get_work_order_resume`/`resume_work_order` are reachable and used by the night plan.
- **RP-07 FIXED:** `applyNightResumePlan` (`src/farmbench/engine/scheduler/index.ts:1200-1248`) applies cancel/resume decisions to `workOrders`, books sunk cost on cancel and rebinds a free qualified machine/operator on resume; the night pass uses engine-derived conditions and `windowOpen: resumeWindowOpen(...)` (`:1418-1466`).
- **RP-06 partial:** observed field conditions are engine-derived and caller-supplied values are rejected (`src/farmbench/tools/registry/scheduler.ts:1094,1207`).

## What is broken or missing now

- **RP-06 residual:** the generated provider schema for the remaining caller-supplied `conditions` key was not re-verified (observed-condition keys are no longer needed — they are engine-derived).
- **RP-08:** `pause_work_order` still passes literal `'operator'` regardless of `reason`.

## Exact fixes

1. Add the generated `conditions` key and a schema-parity test (RP-06 residual).
2. Keep regression coverage on `applyNightResumePlan` (RP-07 now fixed, not re-probed).
3. Map `reason` to a `pausedKind` in `pause_work_order` (RP-08).

*v3 fixed-seed probes were not re-run in v4; current state is source-verified.*
