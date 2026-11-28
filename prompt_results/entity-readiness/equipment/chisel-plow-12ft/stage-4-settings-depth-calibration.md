# Stage 4: Settings, depth and calibration — Chisel plow (12 ft)

Verdict: **Partially functional** for this stage (overall entity verdict; no runtime probe). Evidence classes below are **source-verified** unless marked otherwise.

Entity facts: `chisel_plow_12ft`, tillage, tier T1, operation(s) `till`, 150 hp tractor, 3.7 m, width-derived (acres_per_hour null), 0 days (yard-immediate) lead, 1,400,000¢ new / 735,000¢ used / 31,500¢ lease.

## Complete trace

| Gate | Reality in current source | Exact source symbol | Evidence |
|---|---|---|---|
| Exposed | `calibrate_equipment` with `kind` is published with phase M/A/E; `CALIBRATION_KINDS` is a closed union. | `src/farmbench/tools/registry/machinery-logistics.ts#calibrateToolEntry:107-115; src/farmbench/engine/calibration.ts#CALIBRATION_KINDS:45-58` | source-verified |
| Reachable | A laid-up machine or a freezing day is refused before any worker-hours or stamp; `calibrationKindsForMachine` rejects inapplicable kinds. | `src/farmbench/tools/registry/machinery-logistics.ts:146-177` | source-verified |
| Executed | Routine consumes `CALIBRATION_WORKER_HOURS` (1 h for the relevant kind) and stamps `calibrationDays[kind]` as a day ordinal. | `src/farmbench/engine/calibration.ts:64-97; src/farmbench/tools/registry/machinery-logistics.ts:180+` | source-verified |
| Effective | tillage implements use the `cultivator_depth` 365 d / 1 h routine: 0.8 seedbed factor and a 3% fuel uplift when stale. | `src/farmbench/engine/calibration.ts#CALIBRATION_INTERVAL_DAYS:82-97,#planterSeedErrorPct:333-335,#sprayerOverapplyPct:338-340` | source-verified |
| Observable/recoverable | `*_UNCALIBRATED` notices name `calibrate_equipment {kind:...}` as the enabling tool. | `src/farmbench/engine/machinery-system.ts#applyCalibrationConsequences:972-1185` | source-verified |
| Settled/durable | Overdue planter/sprayer consequences consume persisted `calibrationDays` at settlement, not a caller label. | `src/farmbench/engine/crop-completion.ts:814-855; src/farmbench/engine/crop-operations.ts:552-580` | source-verified |

## Evidence matrix

| Claim | Class | Basis |
|---|---|---|
| Catalog literals, price/lead/hp/width/capacity | committed-artifact + source-verified | read from `src/farmbench/catalog/data/equipment.json` through `parseEquipmentCatalog` |
| Handler → engine → Night → observation → ledger → invariant chain | source-verified | direct reads of the files named in the trace |
| Dispatcher success for this stage | not re-probed | no fixed-seed public-dispatcher probe was authorised |
| Published reference economics | committed-artifact | dated artifact, not proof of today's behaviour |

## Findings in this stage

No open finding is attributed to this stage by the re-audit; shared cross-stage findings are listed in `findings-and-fixes.md`.

## Recently fixed items relevant to this stage

- CHISEL-T-01 (depth calibration coarsens seedbed only in the notice) — FIXED: `applyFieldOperationCompletion` now reads `calibrationOverdue('cultivator_depth', ...)` and multiplies `seedbedQuality` by `CULTIVATOR_DEPTH_SEEDBED_FACTOR` = 0.8 (`src/farmbench/engine/crop-operations.ts:110,1375-1389`). The fuel leg remains live via `cultivatorDepthFuelUpliftPct` (`src/farmbench/engine/calibration.ts:371-397`).
