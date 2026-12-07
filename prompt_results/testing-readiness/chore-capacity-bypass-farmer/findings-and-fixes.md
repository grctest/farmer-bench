# Findings and fixes

Ranked by severity. Fixed setup: seed 42, current ruleset, opening scenario
"standard diversified farm", horizon 365 days. Runtime not re-probed.

---

## F1 (Low) Legacy `schedulableCrewSlots` ignores duty hours and floors at one slot

- Id: F1
- Severity: Low
- Evidence class: source-verified
- File/symbol: `src/farmbench/engine/scheduler/capacity.ts#schedulableCrewSlots`
  (635-648); compare `#crewSlotsAfterReserves` (620-628) and
  `#overheadReserveHoursForState` (495-519).
- Why: The prompt names `schedulableCrewSlots` as the capacity authority, but
  this helper takes only `(effectiveCrew, reserveHoursPerDay)`. It never sees
  standing-duty hours (which are folded into the reserve only inside
  `overheadReserveHoursForState`) and returns `Math.max(1, effectiveCrew - 1)`
  whenever any reserve exists. So even when the reserve would consume every
  crew hour it still advertises one schedulable slot. The live path
  (`crewSlotsAfterReserves`, used by `capacityTruthView`) correctly returns
  zero slots when `crewHours <= 0`. No engine caller uses the legacy helper,
  so this is a stale-authority risk rather than a live exploit.
- Exact fix: delete `schedulableCrewSlots`, or make it delegate:
  `return crewSlotsAfterReserves(state, capacity, effectiveCrew, reserveHoursPerDay).slots;`
  so a single authority governs slots.
- Positive regression: with reserve hours ≥ crew hours, the helper returns 0
  slots. Negative regression: with a small reserve and two crew, it returns 2.

---

## Summary

Critical 0 · High 0 · Medium 0 · Low 1.
