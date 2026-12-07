# Stage 4 - Settings and calibration (best and worst)

## Stage question

Are the concave 4-20 mm / fan 600-1200 rpm / speed <= 8 kph windows enforced, does an out-of-window or stale setting lose graded bushels, and does `calibrate_equipment` with the 365-day combine interval clear the 2% base rotor loss?

## Gate verdicts

| Gate | Verdict | Evidence class | Basis |
|---|---|---|---|
| Exposed | Pass | source-verified | `configure_machine` and `calibrate_equipment` registered once; combine kind is admitted. |
| Reachable | Pass | source-verified | A combine in the fleet can be calibrated; `calibrationKindsForMachine` returns `['combine','tyres']`. |
| Executed | Pass | source-verified | `applyCombineLoss` and `combineLossFromSettings` run at settlement. |
| Effective | Pass | source-verified | Rotor loss cuts lot quantity; cracked grain cuts lot value; overdue calibration adds the base loss. |
| Observable & recoverable | Pass | source-verified | `get_machinery_status` publishes `combineSettings` and `calibrationDays`; a notice states the loss. |
| Settled & durable | Pass | source-verified | `combineLossApplied` is a single-writer stamp. |
| Repeatable & economical | Pass (technical) | source-verified | Idempotent via the stamp. |

## Evidence matrix

| Claim | Exact file:line or symbol | Evidence class | Verdict |
|---|---|---|---|
| Windows concave 4-20, fan 600-1200, speed <= 8 | `src/farmbench/engine/machinery.ts:1615-1621` (`COMBINE_SETTING_WINDOWS`) | source-verified | Confirmed |
| +1 pt per out-of-window, +1.5 pt/kph over 8, capped 12% | `machinery.ts:1636-1662` (`combineRotorLossPct`) | source-verified | Confirmed |
| Cracked-grain dock capped 4% | `machinery.ts:1665-1681` (`crackedGrainDockPct`) | source-verified | Confirmed |
| Combine interval 365 days | `src/farmbench/engine/calibration.ts:84-89` (`CALIBRATION_INTERVAL_DAYS`) | source-verified | Confirmed |
| Calibration kinds include combine | `calibration.ts:47-51` (`CALIBRATION_KINDS`) | source-verified | Confirmed |
| Calibrate stamps `calibrationDays[kind]` | `src/farmbench/tools/registry/machinery-logistics.ts:271-278` | source-verified | Wired |
| Overdue sets loss = rawLoss; calibrated subtracts base | `src/farmbench/engine/machinery-system.ts:1503-1515` | source-verified | Wired |
| Loss reaches the lot | `machinery-system.ts:1516-1533`; `src/farmbench/engine/crop-completion-harvest.ts:832-856,1324` | source-verified | Wired |

## Full trace

- Public tool: `configure_machine` (settings), `calibrate_equipment {kind:'combine'}`.
- Handler: `calibrateToolEntry` validates kind applicability (`machinery-logistics.ts:149-164`), rejects a laid-up or frozen machine (`:167-204`), accrues worker hours, stamps the ordinal (`:271-278`).
- Engine mutation: `applyCombineLoss` (`machinery-system.ts:1449`) reads persisted `combineSettings` and order `effectData`, computes `combineRotorLossPct`/`crackedGrainDockPct`, and rewrites the lot quantity/value once.
- Scheduler/Night: called from the Night pass (`:669`).
- Observation: `COMBINE_SETTINGS_LOSS` notice; status `combineSettings`.
- Ledger/NAV: the lot's reduced value flows to NAV and to the sale ticket.
- Invariants: lot quantity/value remain non-negative integers.

## Source-verified specifics

- A calibrated combine with in-window settings loses nothing because `rawLoss` equals the 2% base and the base is subtracted (`:1511-1513`).
- The field-harvest path applies its own loss first and stamps the lot, so the Night pass does not double-charge (`hasCombineLossApplied`, `src/farmbench/engine/harvest.ts:41`).

## Gaps

- None material. No runtime probe.
