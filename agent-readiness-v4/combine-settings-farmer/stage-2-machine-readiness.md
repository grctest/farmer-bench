# Stage 2 — Machine readiness

Service intervals, breakdown hazard, repair quotes/parts/downtime, grounding and cold-start risk must be real.

## Intended behavior

`lat.md/machinery-labor#Machinery wear` describes service intervals, condition-scaled repair/resale, breakdown hazard and cold-start upset.

## What works now (source-verified)

- `repairQuoteCents`, `repairPartsDelayDays`, `repairDowntimeDays`, `machineGrounded`, `fullConditionValueCents` and the breakdown/wear helpers remain in `src/farmbench/engine/machinery.ts` and are wired through `machinery-system.ts` (v3 probe-confirmed; symbols present).
- `get_machinery_status` reports `hoursUntilService`, `grounded`, `headerId`, `calibrationDays`.

## What is broken or missing now

- **N-07:** `coldStartFailureRisk` (`src/farmbench/engine/machinery.ts`) still has no production caller (source-verified); the live effect is `COLD_START_UPSET_PCT` in `machinery-system.ts`. Functional behaviour is intact; only the documented helper is dead.

## Exact fixes

1. Route the Night cold-start term through `coldStartFailureRisk` or remove the helper.

*v3 fixed-seed probes were not re-run in v4; current state is source-verified.*
