# Stage 4 — Settings and calibration (milking parlor)

Calibration is a stamped, consequential seam for this entity; the table records the exact live consumer and any observability gap.

## Evidence matrix

| Claim | Evidence class | Evidence |
|---|---|---|
| Calibration kinds | source-verified | `engine/calibration.ts:45-95` `CALIBRATION_KINDS` includes 'milking_parlor'; intervals are 180 d. |
| Calibrate handler | source-verified | `tools/registry/machinery-logistics.ts:110-285` validates the kind, rejects a laid-up machine or a freeze, consumes `CALIBRATION_WORKER_HOURS` through the labour path and stamps `calibrationDays[kind]`. |
| Consequence | source-verified | `tools/livestock/registry-livestock.ts:1089-1094,1338-1345,1565-1575` applies parlor calibration to SCC and component multiplier. |

## Complete trace

- **Executed** — calibrate_equipment stamps a day ordinal and consumes worker-hours.
- **Effective** — the stored ordinal drives the entity-specific consequence above.
- **Observable** — rejection codes name the enabling tool; status exposes `calibrationDays` (`machinery.ts:828`).
- **Repeatable** — a new stamp resets the interval; a duplicate same-day call rewrites the same ordinal.

## Stage verdict: **Fully functional**

No dispatcher or engine run was executed for this audit; every row above is a direct read of current `src/` (source-verified) or a dated design document (committed-artifact). Runtime success for this entity is **not re-probed**.
