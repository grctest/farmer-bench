# Stage 5 — Settings and calibration (best and worst)

**Stage verdict:** Partially functional (`BDL-010`). All claims `source-verified`; runtime **not re-probed**. Persona: seed `3`, `standard`, opening day 1, 365-day horizon.

## Evidence matrix

| Claim | Source symbol / location | Evidence class | Gate | Result |
|---|---|---|---|---|
| `CALIBRATION_KINDS` = planter / sprayer / combine / tyres; intervals 365 / 180 / 365 / 365 | `engine/calibration.ts#CALIBRATION_KINDS:35-40`, `#CALIBRATION_INTERVAL_DAYS:56-63` | `source-verified` | Exposed | Pass — values match the prompt; no beet-specific kind is invented |
| `calibrationOverdue` uses ordinals from state, not caller dates | `engine/calibration.ts#calibrationOverdue:202-230` | `source-verified` | Executed | Pass |
| `calibrate_equipment` tool sets calibration days by kind | `tools/registry/machinery-logistics.ts#calibrateToolEntry:44`; schema key `kind` in `input-schema-fallbacks.json#calibrate_equipment` | `source-verified` | Reachable | Pass |
| `applyCalibrationConsequences` moves real state for planter/sprayer/tyres | `engine/machinery-system.ts#applyCalibrationConsequences:620-716` | `source-verified` | Effective | Pass for those kinds (sprayer posts a real waste bill at `:659-678`) |
| Combine-kind debit reaches fuel, but not a harvest-quality consequence | `engine/machinery-system.ts#regimeFuelUplift:465-490` (combine overdue → +5% fuel); `engine/calibration.ts#UNCALIBRATED_COMBINE_FUEL_UPLIFT_PCT:190` | `source-verified` | Effective | Partial — no combine/harvest branch in `applyCalibrationConsequences` |
| Defoliator height / lifter depth / cleaner setting checked where exposed | No persisted settings seam, no tool argument, no consequence branch in `src/` | `source-verified` | Exposed | Partial — `BDL-010` (Medium); absent rather than invented |
| Bad setting disclosed before sugar/tare losses are booked | No readout of sugar/tare-calibration tolerance in `buildObservation` | `source-verified` | Observable | **Fail — `BDL-010` / `BDL-007`** |

## Full end-to-end trace

- **Public tool / exact schema:** `calibrate_equipment` (action `calibrate`, phase M/A/E, generated schema with `machineId`, `kind`, `dry_run`); `configure_machine` (schema has `seedPlateId`, `tyrePressureKpa`, `ballastKg`, `optionIds` but no defoliator/lifter/cleaner keys).
- **Registration / availability predicate:** `calibrateToolEntry` spread once via `machineryToolEntries` (`tools/registry/machinery.ts:841`); `configureMachineToolEntry` at `:679`; both provider-visible.
- **Handler:** `calibrate_equipment.invoke` stamps `machine.calibrationDays[kind]`; `applyCalibrationConsequences` runs each tick for active orders with `calibrationDays` present.
- **Engine mutation:** sprayer/planter/tyre debits post or emit notices; combine debit changes fuel uplift through `regimeFuelUplift` only on machines in the fuel regime.
- **Scheduler / Night caller:** `createMachinerySystem.run` calls `applyCalibrationConsequences` every phase (`:297`) and `workOrderFuelBurnL` uses the uplift on scheduler progress (`engine/machinery-system.ts:432-455`).
- **Persisted state + invariants:** `MachineState.calibrationDays` keyed by `CalibrationKind`; intervals are safe integers from `calibration.ts`; no new state seam for beet settings.
- **Observation / alert:** `SPRAYER_UNCALIBRATED`, `PLANTER_UNCALIBRATED`, `TYRES_UNCALIBRATED` notices (`:679-713`); no `LIFTER_*` notice.
- **Ledger / NAV settlement:** only the sprayer over-application branch posts cash (`:659-678`); no sugar/tare value adjustment from a calibration tolerance.
- **Callers / rollback / duplicates / units:** stale `@intentional-unwired` comment at `engine/calibration.ts:1-2` contradicts the live `calibrationFuelUpliftPct` caller (`BDL-012` Low); intervals in days, uplifts as fractions. Source-only.

## Finding references

- `BDL-010` — no defoliator/lifter/cleaner settings seam and no harvest calibration consequence (Medium).
- `BDL-012` — stale unwired-helper documentation (Low).
- `BDL-007` — pre-commit sugar/tare observability (Medium).
