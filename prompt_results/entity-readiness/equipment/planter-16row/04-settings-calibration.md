# Stage 4: Settings and calibration: best and worst

**Stage verdict: Partially functional** — evidence class **source-verified**; no runtime probe.

## Evidence matrix

| Gate | Status | Evidence |
|---|---|---|
| Exposed | PASS | `calibrate_equipment` with closed `kind` enum; `get_machinery_status` shows calibration state |
| Reachable | PASS | `CALIBRATION_KINDS` includes `planter`; catalog capability `plant` maps to kind `planter` |
| Executed | PARTIAL | apply/consequence/notice all live; `lease_machine` omits the initial stamp (finding below) |
| Effective | PASS | overdue → 12% population error + squared uneven-emergence penalty in persisted stand and graded lot |
| Observable and recoverable | PASS | `PLANTER_UNCALIBRATED` notice with `calibrate_equipment`; explicit `MACHINE_LAID_UP`/`FROZEN_GROUND` codes |
| Settled and durable | PASS | 1 h `CALIBRATION_WORKER_HOURS.planter` accrues pay/fatigue; stamp persists across ticks/year |
| Repeatable and economical | NOT VERIFIED | no seed executed |

## Complete trace

- **Public tool/action and schema.** `calibrate_equipment` (`machinery-logistics.ts#calibrateToolEntry`): `machineId`, `kind` validated against `CALIBRATION_KINDS`, optional `workerId`/`operator`; returns `workerHours`, `labour.payCents`, `calibratedDay`, `nextDueDay/YearIndex`. `get_machinery_status` exposes `calibrationDays`.
- **Registration / availability.** Provider-visible, `M/A/E`; `fallbackArgKeysFor` admits `kind` and aliases. `calibrationKindsForMachine` gates applicability: an inapplicable kind returns `CALIBRATION_NOT_APPLICABLE` (lines 148–161).
- **Handler.** Lay-up and frozen-ground are hard gates (`MACHINE_LAID_UP`, `FROZEN_GROUND` with a `retry after thaw` hint, lines 164–203); known worker must be employed/available; `updateWorkerDay` with `workerHours = CALIBRATION_WORKER_HOURS.planter = 1` accrues pay/fatigue (lines 248–305). Stamp is `calibrationDays[kind] = dayOrdinal(clock)`; next due = ordinal + `CALIBRATION_INTERVAL_DAYS.planter = 365`.
- **Engine mutation / consequences.** `src/farmbench/engine/calibration.ts`: `CALIBRATION_KINDS` (line 39), `CALIBRATION_WORKER_HOURS.planter = 1` (line 61), `CALIBRATION_INTERVAL_DAYS.planter = 365` (line 79), `calibrationOverdue` (missing stamp → `true`, lines 293–321), `planterSeedErrorPct(overdue) = 0.12` (lines 268, 324), `unevenEmergencePenaltyPct = min(1, error²)` (lines 193–199), `calibrationFuelUpliftPct` adds 8% draft/uplift when overdue (lines 375–389). `machinery-system.ts#applyCalibrationConsequences` emits `PLANTER_UNCALIBRATED` for an active/complete plant order on an overdue planter (lines 1313–1326), with enabling tool mapped in `observe-alerts.ts#NOTICE_TOOL` (line 4431). `crop-completion.ts#applyPlantCompletion` reads the bound implement's `calibrationDays['planter']` (attachmentMachine ?? stampedImplement ?? plantMachine, lines 909–940), thins `populationFactor` by `(1 - 0.12)` and `seedQuality` by `(1 - emergencePenalty)` (lines 950–961, 1133).
- **Scheduler / Night / state / ledger.** `createMachinerySystem` calls `applyCalibrationConsequences` each Night (line 665); stamp persists in `machine.calibrationDays`; no cash ledger line for the routine itself — its 1 h cost is labour pay/fatigue. `assertStateInvariants` post-invoke.
- **Exact symbols / evidence.** `calibration.ts#CALIBRATION_KINDS`, `#CALIBRATION_INTERVAL_DAYS`, `#calibrationOverdue`, `#planterSeedErrorPct`, `#unevenEmergencePenaltyPct`, `machinery-logistics.ts#calibrateToolEntry`, `machinery-system.ts#applyCalibrationConsequences`, `crop-completion.ts#applyPlantCompletion`. **Source-verified.**

## Entity-specific checks

- Freshly calibrated planter: correct population (no 12% error) and no `PLANTER_UNCALIBRATED`; a 365-day interval is authoritative.
- Overdue planter: `populationFactor × 0.88`, quality haircut `1 - 0.0144`, 8% fuel uplift — applied to the whole block the 12.2 m / 9 ac/h unit planted, not a record-only notice.
- New **bought** planter is stamped calibrated at purchase (`machinery.ts#deliveredCalibrationDays`, lines 324–339 / 1238–1248). A **leased** planter is not (finding below). Historical `NEW-CAL-DEBT` is therefore re-scoped, not simply repeated.
- Spring calibration is genuinely gated by lay-up/frozen state with actionable retry hints; it cannot be silently skipped.

## Findings

- `PL16-LEASE-CAL-DEBT` **Medium** — see [findings-and-fixes.md](findings-and-fixes.md).

Back to the [pack index](README.md).
