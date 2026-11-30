# Gate 03 — progressive-and-bounded

Progressive and bounded — elapsed time, repeated exposure or worsening conditions produce documented degradation with sane clamps, integer settlement and no instant arbitrary reset.

| Trace item | Evidence | Source symbol / state |
|---|---|---|
| Public tool/action + schema | Extreme concave/fan/rotor/speed settings; stony/lodged/wet harvest; full-tank runs | harvest order with settings payload |
| Registration/availability predicate | `COMBINE_SETTING_WINDOWS` bounds legal settings; calibration overdue uplifts fuel | `src/farmbench/engine/machinery.ts#COMBINE_SETTING_WINDOWS`; `src/farmbench/engine/calibration.ts#UNCALIBRATED_COMBINE_FUEL_UPLIFT_PCT` |
| Handler | Loss appliers clamp rotor/shatter/crack/stone/moisture degradation | `src/farmbench/engine/harvest.ts#combineLossFromSettings`; `src/farmbench/engine/harvest-moisture.ts#moistureCoupledHarvestLossPct` |
| Engine mutation | MISSING — dedicated grain-path fire/spill progression helper with live caller not verified; wear/fuel/downtime/spoilage/debt progression is bounded and integer-settled | wear/fuel/downtime bounded; fire/spill MISSING |
| Scheduler/Night caller | Scheduler applies calibration consequences; Night advances heating/spoilage | `src/farmbench/engine/machinery-system.ts#applyCalibrationConsequences` |
| Persisted state | Loss-applied flag prevents duplicate dockage; tank bu clamped by capacity invariant | `src/farmbench/engine/harvest.ts#hasCombineLossApplied`; `grainTankBu <= grainTankCapacityBu` invariant |
| Observation/alert | Loss/rock/moisture/tank alerts disclose severity and enabling action | harvest alerts |
| Recovery action | Setup correction and drying bounded per lot; repair bounded per job | bounded recovery |
| Buyer/disposal gate | Progressive damage maps to progressive dockage, not arbitrary reset | graded dockage |
| Ledger/NAV settlement | Integer bushel/cent settlement; no fractional compounding | `src/farmbench/engine/ledger.ts#postLedgerEntry` |

Verdict: Partially functional

Evidence class: source-verified
