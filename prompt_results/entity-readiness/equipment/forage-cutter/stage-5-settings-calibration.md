# Stage 5 — Settings and calibration (best and worst)

Verdict: **Partially functional**. The calibration enum and intervals correctly avoid inventing a bogus mower interval, and calibration consequences bite for spray/plant/tyres. A mower has no settings model at all, and the no-kind legacy branch mints free condition/NAV (FC-01).

## Seven gates

| Gate | Result | Basis |
|---|---|---|
| Exposed | Pass | `calibrate_equipment` registered once (`machinery-logistics.ts:41-179`), phase `M/A/E` |
| Reachable | Pass | Requires an existing `machineId`; kind defaults to legacy +1 branch |
| Executed | Partial | Kind path stamps `calibrationDays`; no-kind path mutates condition with no cost |
| Effective | Partial for cutter | `applyCalibrationConsequences` handles only spray/plant/tyres; combine loss only for `harvest` with a combine lot |
| Observable + recoverable | Pass | `calibrationDays` in `get_machinery_status`; `CALIBRATION_STATUS` notice; `nextDueDay` returned |
| Settled + durable | Fail for no-kind branch | +1 condition raises `resaleValueCents`/NAV with no ledger posting |
| Repeatable + economical | Partial | No mower setting tolerance can be breached, so no recoverable failure path exists |

## Evidence matrix

| Claim | Source symbol (file:line) | Observed behavior | Class |
|---|---|---|---|
| No bogus mower interval | `calibration.ts:35-63` | `CALIBRATION_KINDS=[planter,sprayer,combine,tyres]`; intervals 365/180/365/365 | source-verified |
| Kind stamp and worker hours | `machinery-logistics.ts:76-176` | validates kind, accrues labour hours/pay for named worker, writes `calibrationDays[kind]` | source-verified |
| Consequences live on tick | `machinery-system.ts:620-716` (`applyCalibrationConsequences`) | spray over-apply posts waste + `SPRAYER_UNCALIBRATED`; planter/tyre notices only | source-verified |
| Combine consequences | `machinery-system.ts:736-824` (`applyCombineLoss`) | applies rotor/cracked-grain loss to lot `L-${order.id}` for `harvest` orders with combine settings | source-verified |
| No mower cutting-height/conditioner/windrow checks | `calibration.ts:35-63`, `machinery-system.ts:645-714` | no `mower` kind; no setting fields for mowing | source-verified |
| Free condition mint | `machinery-logistics.ts:64-75` | no-kind path calls `withRecomputedResale(candidate, condition+1)` with no ledger post | source-verified |
| Notice | `machinery-system.ts:334-353` | `CALIBRATION_STATUS` notice when extended calibration seam exists | source-verified |

## Full trace

1. **Public tool/action + schema.** `calibrate_equipment({machineId, kind?, workerId?})` (`machinery-logistics.ts:44-49`); generated schema from fallback keys (`registry.ts:392-402`).
2. **Registration/availability.** `calibrateToolEntry` order 69 in `machineryToolEntries` (`registry/machinery.ts:841`).
3. **Handler.** `invokeTool` → handler (`machinery-logistics.ts:50-177`); kind validated against `CALIBRATION_KINDS`; no-kind branch bypasses validation entirely.
4. **Engine mutation.** Kind path writes `MachineState.calibrationDays`; no-kind path writes `condition+1` and recomputed resale.
5. **Scheduler/Night caller.** `applyCalibrationConsequences` and `applyCombineLoss` run from `createMachinerySystem.run` (`machinery-system.ts:297-299`) on active orders.
6. **Persisted state + invariants.** `calibrationDays`, `combineSettings`, `condition`, `resaleValueCents`; `assertStateInvariants` checks ledger/cash but does not constrain free condition writes.
7. **Observation/alert.** `CALIBRATION_STATUS`, `SPRAYER_UNCALIBRATED`, `PLANTER_UNCALIBRATED`, `TYRES_UNCALIBRATED`, `COMBINE_SETTINGS_LOSS`.
8. **Ledger/NAV settlement.** Spray waste posts `crop_protection`/`cash`; no-kind calibration does not post and nevertheless raises NAV through `resaleValueCents` (`scoring.ts:461-464`).
9. **Evidence class.** Source-verified; no runtime probe.

## Findings

- **FC-01 (Critical):** no-kind `calibrate_equipment` increments condition and resale with no ledger post — repeatable free NAV mint.
- **FC-09 (Medium):** no mower settings model; a cutter cannot suffer a disclosed cutting-height/conditioner tolerance breach before acreage is cut.
- Note: a cutter bound to a `harvest` order with `calibrationDays` set can enter the combine-loss path (`machinery-system.ts:740-796`) even though it is not a combine — an unintended consequence of keying only on `operation==='harvest'`.
