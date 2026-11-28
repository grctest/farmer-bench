# Stage 4: Settings and calibration — Pull-type sprayer (60 ft)

Verdict: **Partially functional** for this stage (overall entity verdict; no runtime probe). Evidence classes below are **source-verified** unless marked otherwise.

Entity facts: `sprayer_pull_60ft`, sprayer, tier T1, operation(s) `spray`, 75 hp tractor, 18.3 m boom, 7 ac/h (published acres_per_hour), 7 days lead, 2,200,000¢ new / 1,155,000¢ used / 49,500¢ lease.

## Complete trace

| Gate | Reality in current source | Exact source symbol | Evidence |
|---|---|---|---|
| Exposed | `calibrate_equipment` with `kind` is published with phase M/A/E; `CALIBRATION_KINDS` is a closed union. | `src/farmbench/tools/registry/machinery-logistics.ts#calibrateToolEntry:107-115; src/farmbench/engine/calibration.ts#CALIBRATION_KINDS:45-58` | source-verified |
| Reachable | A laid-up machine or a freezing day is refused before any worker-hours or stamp; `calibrationKindsForMachine` rejects inapplicable kinds. | `src/farmbench/tools/registry/machinery-logistics.ts:146-177` | source-verified |
| Executed | Routine consumes `CALIBRATION_WORKER_HOURS` (1 h for the relevant kind) and stamps `calibrationDays[kind]` as a day ordinal. | `src/farmbench/engine/calibration.ts:64-97; src/farmbench/tools/registry/machinery-logistics.ts:180+` | source-verified |
| Effective | sprayer 180 d / 1 h; `sprayerOverapplyPct` 15% + `overlapWastePct` 7.5% reach cash and efficacy. | `src/farmbench/engine/calibration.ts#CALIBRATION_INTERVAL_DAYS:82-97,#planterSeedErrorPct:333-335,#sprayerOverapplyPct:338-340` | source-verified |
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

- **PULL-S-02 (Medium, open):** Overlap waste is charged unconditionally, ignoring published RTK/guidance status — see `findings-and-fixes.md`.

## Recently fixed items relevant to this stage

- SPRAY-CALIBRATION-EFFICACY — FIXED: `sprayEfficacyForField` reads `overapplyPct`/`overlapPct` off the last completed spray order and haircuts efficacy by up to 50% (`src/farmbench/engine/agronomy-spray-efficacy.ts:5-34`); the `SPRAYER_UNCALIBRATED` notice is not the only result.
