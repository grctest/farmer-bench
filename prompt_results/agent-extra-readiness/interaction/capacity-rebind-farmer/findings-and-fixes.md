# Findings and fixes - capacity rebind

**Verdict: READY.** Live capacity is state-derived on every tick and call, and
`DEFAULT_CAPACITY_RESOURCES` is a fallback. One real defect remains in the truck
fallback; the rest are disclosure and override gaps.
Evidence: source-verified; runtime-probed: none.

## High

### F1 - Out-of-service truck still yields one truck slot

- Evidence: `src/farmbench/engine/scheduler/capacity.ts#capacityResourcesForState`
  sets `trucks: serviceableTrucks` where `serviceableTrucks` counts only the
  serviceable fleet, but the expression is inside the returned object with
  `base` spread first; when no truck is serviceable it returns `base.trucks`
  (default 1) - capacity.ts:381-383, 395-398; doc comment claims the opposite
  (capacity.ts:395-397), and `lat.md/scheduler.md#Capacity` repeats it.
- Live caller: `src/farmbench/engine/scheduler/index.ts` (index.ts:676) and
  `src/farmbench/runner/dispatcher.ts` (dispatcher.ts:427-429), consumed by the
  truck gate at scheduler/index.ts:1263-1268.
- Impact: a farm whose only truck is broken can still dispatch one truck
  operation per phase on a phantom slot, contradicting the published contract.
- Fix: return `base.trucks` only when no truck entries exist; return 0 when
  truck entries exist but none are serviceable. Add a unit test for both cases.

## Medium

### F2 - Caller-pinned overhead reserve survives the state derivation

- Evidence: `...base` at capacity.ts:386 and
  `resources.overheadReserveHours ?? overheadReserveHoursForState(state)` at
  capacity.ts:797; `createSession` accepts `capacityResources`
  (dispatcher.ts:411).
- Impact: a caller can freeze part of capacity while assets change, weakening
  the rebind guarantee.
- Fix: ignore `base.overheadReserveHours` on the live path (or remove the
  parameter from `createSession`).

### F3 - Capacity readout is aggregate, with no per-asset attribution

- Evidence: `capacityTruthView` (capacity.ts:1015-1024) reports totals only.
- Impact: the agent cannot tell which purchase would raise dispatch slots.
- Fix: add per-asset contributions and grounded/undelivered ids.

### F4 - Unavailable workers count toward crew slots

- Evidence: `crew: 1 + employed` counts all employed hands
  (capacity.ts:348-351, 389); availability is only checked later by
  `operatorQualifiedForOperation` (scheduler/index.ts:1300-1308).
- Impact: `get_action_capacity` can promise slots that cannot be staffed.
- Fix: either exclude unavailable hands from the capacity readout or publish
  them as a separate `unavailableCrew` count with reasons.

## Low

### F5 - No isolated rebind evidence artifact

- Evidence: reference year records NAV/profit only
  (`docs/reference/scripted-year-baseline.json`,
  `scripts/check-reference-year.ts`).
- Fix: add a paired scripted run (same seed, +1 machine) to the reference
  report, or a unit test comparing `phaseCapacity` before/after.

## Verified working (not findings)

- No session-frozen capacity snapshot: recomputed at scheduler/index.ts:676 and
  dispatcher.ts:427-429.
- Machines exclude grounded/laid-up/out-of-service/undelivered units
  (capacity.ts:372-380).
- `DEFAULT_CAPACITY_RESOURCES` never supplies crew (capacity.ts:389).
- Purchase tools persist to the exact arrays capacity reads.
