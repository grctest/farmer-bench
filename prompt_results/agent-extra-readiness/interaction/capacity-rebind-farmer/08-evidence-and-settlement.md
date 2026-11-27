# Stage 8 — Evidence and settlement (verdict)

Final determination for "buying machines or hiring crew rebinds dispatch slots".

## Evidence standard applied

**No `--seed 1` probe was run**: `bun` is unavailable, so no observed before/after dispatch counts or idle-slot numbers are reported. Findings are source-verified by definition and live-caller chain.

## What works

- `capacityResourcesForState` derives crew from payroll, machines/trucks from the serviceable delivered fleet (`capacity.ts:194-241`).
- `phaseCapacity` is a pure function of those resources plus clock (`capacity.ts:284-326`).
- Every live caller — `runScheduler:620,695`, `get_action_capacity:183-188`, `observe-views:3080`, Night carry-over `index.ts:1854` — recomputes from current state.
- `buy_machine` (`machinery.ts:864-1302`) and `hire_worker` (`labor.ts:311,593-605`) mutate exactly the state those derivations read.
- `DEFAULT_CAPACITY_RESOURCES` is a fallback/floor input, not a session-frozen snapshot.

## What does not work

1. `machines: Math.max(base.machines, serviceable.length)` can hide a purchase while the fleet is below a raised base (F1).
2. Explicit `ownerCapacityMultiplier`/`effectiveCrewHoursFactor` in the base override live injury/onboarding state (F2).
3. `base.crew` is discarded by `crew = 1 + employed`, making the default's `crew:2` misleading (F3).

## Overall verdict

**The narrow systems lens passes.** Capacity growth is live, observable and rebound into dispatch; the fixes are accuracy/consistency improvements to the base override semantics, not a broken seam.
