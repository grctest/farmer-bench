# Stage 5 — Settings and calibration (best and worst)

Stage verdict: **Partially functional**. Evidence class: **source-verified**.

There is no fake roller calibration kind: `CALIBRATION_KINDS` is planter/sprayer/combine/tyres. Ballast and tyre-pressure settings are exposed through `configure_machine`, and `applyCalibrationConsequences` changes real state for genuinely overdue spray/plant/tyre work. Two defects remain: an unkind `calibrate_equipment` call is a free, repeatable +1 condition/NAV mint (R-01), and a `tyres` stamp can be placed on a roller, creating a fake overdue notice (R-13).

## Evidence matrix

| Claim | Class | Source symbol / file:line | Gate |
|---|---|---|---|
| No roller calibration kind | source-verified | `src/farmbench/engine/calibration.ts:34-63` | Exposed |
| Intervals planter 365 / sprayer 180 / combine 365 / tyres 365 | source-verified | `calibration.ts:55-63` | Effective |
| Ballast / tyre pressure exposed and persisted | source-verified | `src/farmbench/tools/registry/machinery-configure.ts:280-329` | Reachable |
| `applyCalibrationConsequences` changes real state (spray waste posting + notices) | source-verified | `src/farmbench/engine/machinery-system.ts:620-716` | Executed, Effective |
| No-kind calibration = free +1 condition, no ledger | source-verified | `src/farmbench/tools/registry/machinery-logistics.ts:64-75`; `src/farmbench/engine/machinery.ts:286-298` | Effective (R-01) |
| Any kind can be stamped on any machine → fake tyre overdue on roller | source-verified | `machinery-logistics.ts:76-90,143-154`; `calibration.ts:34-40`; `machinery-system.ts:703-713` | Observable (R-13) |
| Stale setting disclosed via notices | source-verified | `machinery-system.ts:679-713`; `src/farmbench/engine/observe-alerts.ts:717-728` | Observable |

## Full trace

- **Public tool / action + exact schema:** `calibrate_equipment` (domain `machinery`, action `calibrate`, phase `M/A/E`, generated schema admitting `machineId`, `kind`, `workerId`, `dry_run`; `kind` is a free string at validation but whitelisted inside the `kind`-present branch), `configure_machine` (`ballastKg`, `tyrePressureKpa`, `optionIds`).
- **Registration / availability predicate:** `calibrateToolEntry` `machinery-logistics.ts:41`; `configureMachineToolEntry` `machinery.ts:679`; no availability predicate; dry-run wrapped.
- **Handler:** `calibrateToolEntry.invoke` `machinery-logistics.ts:50-177`; `configure_machine.invoke` `machinery-configure.ts`.
- **Engine mutation:** `calibrationDays[kind] = dayOrdinal(...)` `machinery-logistics.ts:143-151`; no-kind branch calls `withRecomputedResale(condition + 1)` `machinery-logistics.ts:64-69`; `applyCalibrationConsequences` posts spray waste and emits `SPRAYER_UNCALIBRATED`/`PLANTER_UNCALIBRATED`/`TYRES_UNCALIBRATED` notices `machinery-system.ts:645-713`.
- **Scheduler / Night caller:** `createMachinerySystem.run` calls `applyCalibrationConsequences(next, clock, seed)` on every tick `machinery-system.ts:297`.
- **Persisted state + invariants:** `machine.calibrationDays` validated as bounded record (`src/farmbench/engine/state/invariants-foundation.ts`); condition/resale recomputed through `withRecomputedResale` `machinery.ts:286`.
- **Observation / alert:** `get_machinery_status` projects `calibrationDays` `machinery.ts:288`; `CALIBRATION_STATUS` notice `machinery-system.ts:334-353`.
- **Ledger / NAV settlement:** genuine spray over-application debits `crop_protection` / credits `cash` `machinery-system.ts:660-677`; the free +1 touch-up has **no ledger posting** (R-01).
- **Exact source symbols:** `CALIBRATION_KINDS` `calibration.ts:35`; `CALIBRATION_INTERVAL_DAYS` `calibration.ts:56`; `calibrationOverdue` `calibration.ts` (used at `machinery-system.ts:643-644`); `applyCalibrationConsequences` `machinery-system.ts:620`; `calibrateToolEntry` `machinery-logistics.ts:41`.

## Result

Stage 5 is partially functional: calibration consequences are live for the intended kinds but the no-kind path mints asset value (R-01 Critical) and the kind check is machine-agnostic (R-13 Low).
