# Stage 4 — Settings and calibration (best and worst)

**Stage verdict:** Partially functional. Calibration stamps a persisted clock, overdue tyres/sprayer calibration changes persisted fuel/cash outcomes, and `configure_machine` records the chosen implement. The planter emergence penalty is notice-only. Evidence `source-verified`; runtime `not re-probed`.

## Evidence matrix

| Claim | Source symbol / location | Evidence class | Gate | Result |
|---|---|---|---|---|
| `CALIBRATION_KINDS` / `CALIBRATION_INTERVAL_DAYS` | `engine/calibration.ts:35-40,55-63` (`planter 365`, `sprayer 180`, `combine 365`, `tyres 365`) | `source-verified` | Exposed | Pass |
| `calibrate_equipment` resets clock | `tools/registry/machinery-logistics.ts#calibrateToolEntry:41-179` (`calibrationDays[kind]` stamped at `:143-149`, `nextDueDay` at `:152-175`) | `source-verified` | Executed / Effective | Pass — persisted `machine.calibrationDays[kind]` ordinal |
| Overdue calibration changes persisted outcome | `engine/machinery-system.ts#applyCalibrationConsequences:620-716` (sprayer cash waste `:645-678`; tyres fuel via `#regimeFuelUplift:464-490`); `engine/calibration.ts#calibrationOverdue:202-230` (never-calibrated = overdue from day 1) | `source-verified` | Effective | Partial — sprayer waste posts `crop_protection`/`cash`; tyres raise fuel burn; planter penalty notice-only (`UT75-006`); overlapWastePct folded into sprayer waste (`:651,655`) |
| `unevenEmergencePenaltyPct` applied to a paired planter outcome | `engine/calibration.ts:102-108`; only consumer `engine/machinery-system.ts:700` inside a notice message | `source-verified` | Effective | **Fail** — no persisted field/stand/lot change (`UT75-006`) |
| `configure_machine` records implement not caller label | `tools/registry/machinery-configure.ts:140-160,315-334`; `checkMachineConfigure` `engine/machinery.ts:463-524` | `source-verified` | Effective | Pass (power gate conditional — `UT75-001`) |
| Over-tier attachment refused | `engine/machinery.ts:483-497` | `source-verified` | Effective | Pass when `attachmentId` passed; not enforced at generic activation (`UT75-001`) |
| Legacy no-kind calibration touch-up | `machinery-logistics.ts:64-75` (`withRecomputedResale(condition+1)`) | `source-verified` | Effective | Pass — does not stamp clock (documented legacy path) |

## Full end-to-end trace

- **Public tool / exact schema:** `calibrate_equipment` (`action: calibrate`, `phase M/A/E`, generated schema admits `machineId`/`machine_id`, `kind`, `workerId`/`worker_id`/`operatorId`/`operator`); `configure_machine` (stage 2). Calibration worker-hours `CALIBRATION_WORKER_HOURS` (`engine/calibration.ts:45-53`) routed through `updateWorkerDay` (`machinery-logistics.ts:95-142`).
- **Registration / availability:** `calibrateToolEntry` and `configureMachineToolEntry` each spread once into `machineryToolEntries` (`tools/registry/machinery.ts:679,841`); registry uniqueness asserted (`tools/registry.ts:432-441`); generated closed schemas (`tools/input-schema-fallbacks.json#calibrate_equipment/#configure_machine`).
- **Handler:** `calibrate_equipment` at `machinery-logistics.ts:50-177`; `configure_machine` at `machinery-configure.ts:28-425`.
- **Engine mutation:** `machine.calibrationDays[kind] = dayOrdinal(yearIndex, day)`; labour hours/pay via `updateWorkerDay`; `machine.attachmentId/headerId/configure` stamp; option price ledger debit.
- **Scheduler / Night caller:** `applyCalibrationConsequences` runs in the machinery tick for active orders with `lastProgressTick === clock.ticks` (`engine/machinery-system.ts:297,628-636`); `regimeFuelUplift` applied in the same tick's fuel draw (`:192-203,465-490`); `applyCombineLoss` at Night-completed harvest (`:298,736-824`).
- **Persisted state + invariants:** `machine.calibrationDays`, `machine.configure`, `machine.attachmentId`; `assertConditions` bounds condition; option price safe-integer.
- **Observation / alert:** `CALIBRATION_STATUS` notice when `extendedSystems.calibration` exists (`machinery-system.ts:334-353`); `SPRAYER_UNCALIBRATED`, `PLANTER_UNCALIBRATED`, `TYRES_UNCALIBRATED` notices (`:679-713`); `get_machinery_status` exposes `calibrationDays` (`tools/registry/machinery.ts:288`); these notices are `passiveNotices` — no named enabling tool (`UT75-008`).
- **Ledger / NAV settlement:** sprayer over-application waste debits `crop_protection`/credits `cash` (`:660-677`); tyre/calibration fuel uplift changes the work-order fuel posting via `fuelConsumptionPosting` (`engine/machinery.ts:770-794`); planter penalty has no ledger/NAV effect.
- **Callers / rollback / duplicates / units:** `calibrationOverdue` throws on malformed ordinals (`calibration.ts:210-226`); worker-hours default owner (unpriced) or fail closed on unknown/exhausted worker (`machinery-logistics.ts:106-142`); no caller-controlled price; single registration.

## Finding references

- `UT75-006` — planter emergence penalty never reaches persisted crop/lot state (Medium).
- `UT75-001` — over-tier attachment gate not enforced on generic work-order activation (High).
- `UT75-008` — calibration notices lack `calibrate_equipment` enabling tool in observation (Medium).
- `UT75-013` — stale `@intentional-unwired` comment in `engine/calibration.ts:2` contradicts live callers (Low).
