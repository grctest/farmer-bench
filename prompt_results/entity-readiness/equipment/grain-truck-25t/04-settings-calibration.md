# Stage 4 — Settings and calibration: best and worst

**Stage verdict: Partially functional**
Evidence: **source-verified** + **committed-artifact**. No runtime probe.

## Evidence matrix

| # | Claim | Exact source symbol | Result | Class |
|---|---|---|---|---|
| 4.1 | `calibrate_equipment` admits truck `tyres`, resets 365-day clock | `calibration.ts#CALIBRATION_KINDS#39-52` (`tyres`), `#CALIBRATION_INTERVAL_DAYS#76-91` (`tyres: 365`); `machinery-logistics.ts#calibrationKindsForMachine#65-104` maps `truck → ['tyres']`; handler `#277-310` stamps `calibrationDays` + `nextDue` | Pass | source-verified |
| 4.2 | Gate refuses unknown/inapplicable kind and lay-up/frozen ground | `machinery-logistics.ts#132-203` (`VALIDATION_ERROR`, `CALIBRATION_NOT_APPLICABLE`, `MACHINE_LAID_UP`, `FROZEN_GROUND`) | Pass | source-verified |
| 4.3 | `configure_machine` records settings from bounded args, not caller label | `machinery-configure.ts#530-546` (tyre kPa bounds), `#645-688` stamps `configure.tyrePressureKpa/ballastKg/installedOptions/implementWeightKg`; `checkMachineConfigure#348-379` | Pass | source-verified |
| 4.4 | Overloaded/misconfigured truck refused with actionable correction | `machinery.ts#checkMachineConfigure#904-939` (`IMPLEMENT_INCOMPATIBLE`, `LOADER_OVERLOAD`); `scheduler/index.ts#PAYLOAD_EXCEEDED/GVW_BREACH` with `reduce_bushels`/`reschedule`; `configure_machine` returns `enablingTool: calibrate_equipment` in `preWorkQuote#791-792` | Pass | source-verified |
| 4.5 | Stale tyre calibration raises truck fuel burn (worst case) | `machinery-system.ts#regimeFuelUplift#978-997` sets `tyresOverdue`; but `roadHaulBurnL#792-827` ignores `calibrationUplift`, and hauls take the road branch `#402-408`, `#909-916` | **Fail** — TR-TYRE-CAL-BYPASS | source-verified |

## Complete trace

- **Public tool / action + schema.** `calibrate_equipment` (`machinery`, `calibrate`, `M/A/E`, generated closed fallback schema with `kind` validated against `CALIBRATION_KINDS#132-147`); `configure_machine` (`machinery`, `configure`, `M/A/E`, declared/fallback keys including `tyrePressureKpa`, `ballastKg`, `optionIds`, `actualLoadT`, `misuseOverride`).
- **Registration and availability.** Both single-registered; `calibrateToolEntry` order 69 (`machinery-logistics.ts#109`), `configureMachineToolEntry` order 47.5 (`machinery-configure.ts#145`); available in `M/A/E`, gated by machine existence, lay-up and freeze (`calibrate`) and catalog applicability (`configure`).
- **Handler.** `calibrate_equipment` checks `kind`, catalog applicability, lay-up, weather freeze, worker availability, then stamps `calibrationDays[kind] = dayOrdinal(...)` and computes `nextDueOrdinal = ordinal + CALIBRATION_INTERVAL_DAYS[kind]` (`#277-310`). `configure_machine` validates geometry/options/tyre/ballast/load and stamps the `configure` seam (`#645-688`), posting option price when present (`#697-715`).
- **Engine mutation.** Only persisted `calibrationDays` and `configure` stamps; `withRecomputedResale` when options add asset basis (`machinery-configure.ts#690-693`). No grain or hours minted by calibration itself; worker hours accrue through the labour path (`machinery-logistics.ts#204-262`).
- **Scheduler / Night caller.** `calibrationOverdue(kind, day, now)` read by `regimeFuelUplift` (`machinery-system.ts#986-997`) and by `applyCalibrationConsequences` (`#1213-1256`, `#1450-1458`) which publishes tyre overdue notices; the live machinery tick reads these seams every phase.
- **Persisted state and invariants.** `machine.calibrationDays` (per-kind ordinal) and `machine.configure`; `assertStateInvariants` post-invoke/post-tick; `state/invariants.ts#1487-1503` validates the installed-field/rate seam.
- **Observation / alert.** `get_machinery_status#781, #795-796` publishes `calibrationDays`, `configure`, `installedOptions`; `machinery-system.ts#1450-1458` notice "Soft/wrong-pressure tyres raise fuel burn and compaction risk" with `calibrationEnablingTool: calibrate_equipment` (`machinery-configure.ts#792`); refused kinds list `validKinds`/`validKinds: []` reason.
- **Ledger / NAV settlement.** Calibration accrues worker pay only (`labourPayCents`, no cash/repairs line — `machinery-logistics.ts#117` description, `#214-262`); option installation posts `equipment` debit / `cash` credit (`machinery-configure.ts#697-715`). No caller-controlled price.
- **Exact source symbols.** `engine/calibration.ts#39-52, #76-91, #293-360`; `engine/machinery.ts#849-981`; `engine/machinery-system.ts#978-997, #1213-1256, #1450-1458`; `tools/registry/machinery-logistics.ts#65-104, #109-314`; `tools/registry/machinery-configure.ts#145-794`; `tools/registry/machinery.ts#638-824`.
- **Evidence class.** source-verified (catalog/calibration constants are committed-artifact).

## Gate assessment

Exposed ✓ · Reachable ✓ · Executed ✓ (stamps clock) · Effective ✓ for grade/planter/harvest paths, **partial for truck road hauls** · Observable ✓ · Settled ✓ · Repeatable ✓. The truck's stale-calibration worst case is observable but not priced into its dominant fuel path (TR-TYRE-CAL-BYPASS). The earlier TR-CAL-SCOPE concern is resolved for this entity (`truck → ['tyres']`).

Back to the [pack index](README.md).
