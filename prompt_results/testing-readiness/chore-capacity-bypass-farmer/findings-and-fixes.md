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
- Re-verified: `schedulableCrewSlots` is still at
  `src/farmbench/engine/scheduler/capacity.ts:635-648` and still returns
  `Math.max(1, effectiveCrew - 1)` for any positive reserve (`:647`);
  `crewSlotsAfterReserves` (`:620-628`) is the live path used by
  `capacityTruthView` (`:707-722`) and by `get_action_capacity`
  (`src/farmbench/tools/registry/scheduler.ts:215-220`). It has no engine
  caller, but it is exported public API (`src/farmbench/public/engine.ts:797`,
  `src/farmbench/public/engine-operations.ts:142`,
  `src/farmbench/api-manifest.json:944`) and `lat.md/scheduler.md:47` still
  names it as the slot authority. (source-verified)
- Improved fix: the proposed one-line delegation cannot compile against the
  current signature - the helper receives neither `state` nor a
  `PhaseCapacity`. Deleting it is also not free: it is re-exported from two
  public barrels and listed in the API manifest. Either (a) deprecate it,
  point `lat.md/scheduler.md:47` at `crewSlotsAfterReserves`, and remove it
  from the public barrels/manifest in the next breaking release; or (b) change
  its signature to `(state, capacity, effectiveCrew, reserveHoursPerDay)` and
  delegate to `crewSlotsAfterReserves`, accepting a public API change.
  Regression: with reserve hours ≥ crew hours the helper (or replacement)
  reports 0 slots; with two crew and a small reserve it reports 2; no public
  export disappears without a matching manifest update.

---

## Summary

Critical 0 · High 0 · Medium 0 · Low 1.

## Enhancement pass summary

- Confirmed: F1 (Low) - still true at `capacity.ts:635-648`; public-API
  exposure and the stale `lat.md/scheduler.md:47` reference added to the
  finding.
- Corrected: none.
- Invalidated: none.
- New: none.
- Stale references located: `workerWithinDailyShiftCap` is owned by
  `src/farmbench/engine/labor.ts:509-520` (inner
  `withinOperatorDailyShiftCap` `:523-542`), not the bare `labor.ts:522-542`
  cited in `verification.md`; `advanceStandingDuties` is owned by
  `src/farmbench/engine/workforce.ts:644` (the `delegation.ts:424` call site
  remains valid).
- Evidence classes: source-verified only; runtime not re-probed.
