# Stage 4 — Settings and calibration: best and worst

**Stage verdict:** Partially functional. Evidence `source-verified`; runtime `not re-probed`.

## Evidence matrix

| Claim | Source symbol / location | Evidence class | Gate | Result |
|---|---|---|---|---|
| `calibrate_equipment` with `CALIBRATION_KINDS`/`CALIBRATION_INTERVAL_DAYS` resets the clock | `engine/calibration.ts# CALIBRATION_KINDS:35-40`, `#CALIBRATION_INTERVAL_DAYS:56-63` (planter/tyres 365 d); `tools/registry/machinery-logistics.ts#calibrateToolEntry:41-179` (stamp `:143-154`) | `source-verified` | Executed | Pass |
| Overdue planter changes a persisted outcome via `planterSeedErrorPct`/`overlapWastePct`/`unevenEmergencePenaltyPct` | `engine/machinery-system.ts#applyCalibrationConsequences:620-716` — planter branch `:690-702` computes error and prints penalty **in a notice only**; `engine/calibration.ts#planterSeedErrorPct:233-235`, `#unevenEmergencePenaltyPct:103-108` | `source-verified` | Effective | **Fail** — no field/cropStand/lot mutation (`RC150-004`) |
| Sprayer overdue does bite (cash waste) — contrast case | `machinery-system.ts:645-688` posts `crop_protection`/`cash` waste | `source-verified` | Effective | Pass |
| Tyre calibration changes fuel burn | `machinery-system.ts#regimeFuelUplift:465-490` → `calibrationFuelUpliftPct` (`calibration.ts:257-269`) → `machineFuelBurnL` | `source-verified` | Effective | Pass |
| `configure_machine` records the chosen implement rather than trusting a caller label | `machinery-configure.ts:66-88,315-334` | `source-verified` | Effective | Pass |
| Ballast/tyre pressure/weight stamped and priced | `machinery-configure.ts:247-313` (bounded weight/pressure), `engine/machinery.ts#machineWeightFuelUpliftPct:746-763` | `source-verified` | Effective | Pass |
| Bad calibration yields a notice with an enabling tool | `NOTICE_TOOL_BY_CODE` (`observe-alerts.ts:1495-1547`) omits `PLANTER_UNCALIBRATED`/`TYRES_UNCALIBRATED`/`SPRAYER_UNCALIBRATED` | `source-verified` | Observable | **Fail** (`RC150-007`) |

## Full end-to-end trace

- **Public tool / exact schema:** `calibrate_equipment` (`action: calibrate`, phase `M/A/E`, closed schema admits `machineId`/`machine_id`, `kind`, `workerId`/`worker_id` — `input-schema-fallbacks.json#tools.calibrate_equipment`); `configure_machine` as in stage 2.
- **Registration / availability predicate:** `calibrateToolEntry` once at `tools/registry/machinery.ts:841` via `machineryToolEntries`; `configureMachineToolEntry` at `:679`; no availability predicate.
- **Handler:** `calibrateToolEntry.invoke` `machinery-logistics.ts:50-177`; kind validation `:76-90`; labour path `:92-142`; stamp `:143-154`.
- **Engine mutation:** writes `machine.calibrationDays[kind] = dayOrdinal(yearIndex, day)`; optional hired-worker pay accrual; legacy no-kind path adds +1 condition via `withRecomputedResale` (`:64-75`).
- **Scheduler / Night caller:** `createMachinerySystem.run` calls `applyCalibrationConsequences` at `machinery-system.ts:297`; `regimeFuelUplift` consumes overdue flags on every active order at `:193-197,465-490`.
- **Persisted state + invariants:** `machine.calibrationDays`; `assertStateInvariants` (`invariants.ts:896-905`) checks numeric fields; no invariant ties a planter penalty to a lot.
- **Observation / alert:** `PLANTER_UNCALIBRATED` / `TYRES_UNCALIBRATED` notice text at `machinery-system.ts:690-713`; status exposes `calibrationDays` (`machinery.ts:288`); no named enabling tool (`RC150-007`).
- **Ledger / NAV settlement:** sprayer branch posts cash waste once (`machinery-system.ts:660-677`); planter branch posts nothing (`RC150-004`); calibration labour pay accrues to worker state but no cash ledger posting for owner-default ritual.
- **Callers / rollback / duplicates / units:** invalid `kind` → `VALIDATION_ERROR` (`:81-89`); unknown worker → `NO_OPERATOR`/`OPERATOR_EXHAUSTED`; `addNoticeOnce` (`machinery-system.ts:827-835`) dedupes daily notices; intervals are whole days.

## Finding references

- `RC150-004` — planter emergence penalty is notice-only, never persisted to crop/lot value (Medium).
- `RC150-007` — calibration notices passive (Medium).
- `RC150-014` — stale `@intentional-unwired` marker contradicts live calibration imports (Low).
