# Stage 4: Settings, moisture and calibration — Baler + hay equipment

Verdict: **Partially functional** for this stage (overall entity verdict; no runtime probe). Evidence classes below are **source-verified** unless marked otherwise.

Entity facts: `baler_hay_equipment`, baler, tier T1, operation(s) `bale_straw + bale_forage`, 75 hp tractor, 1.5 m, width-derived (acres_per_hour null), 7 days lead, 3,500,000¢ new / 1,837,500¢ used / 78,750¢ lease.

## Complete trace

| Gate | Reality in current source | Exact source symbol | Evidence |
|---|---|---|---|
| Exposed | `calibrate_equipment` with `kind` is published with phase M/A/E; `CALIBRATION_KINDS` is a closed union. | `src/farmbench/tools/registry/machinery-logistics.ts#calibrateToolEntry:107-115; src/farmbench/engine/calibration.ts#CALIBRATION_KINDS:45-58` | source-verified |
| Reachable | A laid-up machine or a freezing day is refused before any worker-hours or stamp; `calibrationKindsForMachine` rejects inapplicable kinds. | `src/farmbench/tools/registry/machinery-logistics.ts:146-177` | source-verified |
| Executed | Routine consumes `CALIBRATION_WORKER_HOURS` (1 h for the relevant kind) and stamps `calibrationDays[kind]` as a day ordinal. | `src/farmbench/engine/calibration.ts:64-97; src/farmbench/tools/registry/machinery-logistics.ts:180+` | source-verified |
| Effective | `baler` 365 d / 1 h routine exists and stamps a debt, but `balerCalibrationLossPct` has no live consumer (BALER-B-01). | `src/farmbench/engine/calibration.ts#CALIBRATION_INTERVAL_DAYS:82-97,#planterSeedErrorPct:333-335,#sprayerOverapplyPct:338-340` | source-verified |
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

- BALER-CALIBRATION-KIND — FIXED (partial): `CALIBRATION_KINDS` now includes `'baler'` and `calibrationKindsForMachine` maps `baler` machines to `['baler']` (`src/farmbench/engine/calibration.ts:56`, `src/farmbench/tools/registry/machinery-logistics.ts:99`). The bounded quality debit itself is still unwired — see BALER-B-01.
