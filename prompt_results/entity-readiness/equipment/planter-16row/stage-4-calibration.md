# Stage 4: Settings and calibration — Planter (16-row)

Verdict: **Partially functional** for this stage (overall entity verdict; no runtime probe). Evidence classes below are **source-verified** unless marked otherwise.

Entity facts: `planter_16row`, planter, tier T2, operation(s) `plant`, 150 hp tractor, 12.2 m, 9 ac/h (published acres_per_hour), 21 days lead, 6,500,000¢ new / 3,412,500¢ used / 146,250¢ lease.

## Complete trace

| Gate | Reality in current source | Exact source symbol | Evidence |
|---|---|---|---|
| Exposed | `calibrate_equipment` with `kind` is published with phase M/A/E; `CALIBRATION_KINDS` is a closed union. | `src/farmbench/tools/registry/machinery-logistics.ts#calibrateToolEntry:107-115; src/farmbench/engine/calibration.ts#CALIBRATION_KINDS:45-58` | source-verified |
| Reachable | A laid-up machine or a freezing day is refused before any worker-hours or stamp; `calibrationKindsForMachine` rejects inapplicable kinds. | `src/farmbench/tools/registry/machinery-logistics.ts:146-177` | source-verified |
| Executed | Routine consumes `CALIBRATION_WORKER_HOURS` (1 h for the relevant kind) and stamps `calibrationDays[kind]` as a day ordinal. | `src/farmbench/engine/calibration.ts:64-97; src/farmbench/tools/registry/machinery-logistics.ts:180+` | source-verified |
| Effective | planter 365 d / 1 h; `planterSeedErrorPct` 12% and squared emergence penalty reach stand settlement. | `src/farmbench/engine/calibration.ts#CALIBRATION_INTERVAL_DAYS:82-97,#planterSeedErrorPct:333-335,#sprayerOverapplyPct:338-340` | source-verified |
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

- **PLANTER-P-01 (Medium, open):** A new planter is calibration-overdue from day 0 unless a dealer kit or explicit calibration is booked — see `findings-and-fixes.md`.

## Recently fixed items relevant to this stage

- PLANTER-OVERDUE-STAND: current `applyPlantCompletion` reads the bound implement's `calibrationDays.planter` and multiplies population and seed quality (`src/farmbench/engine/crop-completion.ts:814-855`); the `PLANTER_UNCALIBRATED` notice is no longer the only consequence.
- PLANTER-FUEL-UPLIFT: overdue planter draft is charged through `calibrationFuelUpliftPct` in `regimeFuelUplift` (`src/farmbench/engine/machinery-system.ts:801-837`), not merely disclosed.
