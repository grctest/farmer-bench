# Stage 6 — Default fallback

**Verdict:** WORKS — prior truck defect resolved
**Evidence:** source-verified; runtime-probed: none.

Question: is `DEFAULT_CAPACITY_RESOURCES` only a fallback, or a value frozen into
the session that overrides live state?

## What works

`src/farmbench/engine/scheduler/capacity.ts#DEFAULT_CAPACITY_RESOURCES`
(`capacity.ts:81-85`) is `{ crew: 2, machines: 1, trucks: 1 }` with no reserve
field. In `capacityResourcesForState` (`capacity.ts:343-408`):

- **Crew is never inherited** — `crew: 1 + employed` always overwrites `base.crew`
  (`capacity.ts:389`). The default's `crew: 2` cannot mint a phantom hand.
- **Trucks are never inherited** — `trucks: serviceableTrucks` unconditionally
  (`capacity.ts:381-383, 398`). `base.trucks` is not used, so an owned but broken
  truck yields zero truck slots. The doc comment at `capacity.ts:395-397` now
  agrees with the code.
- **Machines fall back only for an empty fleet** — 
  `state.machinery.machines.length > 0 ? serviceable.length − grounded : base.machines`
  (`capacity.ts:391-394`). `lat.md/scheduler.md:174` describes this as a
  "machine floor ... never a phantom crew or truck slot".
- **The default carries no `overheadReserveHours`**, so the live path derives the
  reserve from state (`capacity.ts:514-545, 813-832`).

`src/farmbench/engine/systems.ts:162` and
`src/farmbench/runner/dispatcher.ts:411, 436` pass the default only as a base;
`src/farmbench/engine/scheduler/index.ts:2292-2296` re-derives the binding fields
every tick.

## Resolved since prior audit

- **Prior F1 (out-of-service truck still yielded one truck slot) is FIXED.**
  The prior report cited `capacity.ts:395-398` returning `base.trucks` when
  `serviceableTrucks === 0`. Current source returns `trucks: serviceableTrucks`
  with no fallback (`capacity.ts:398`), and the truck gate reads
  `truckSlots = effectiveResources.trucks ?? 1`
  (`src/farmbench/engine/scheduler/index.ts:798, 1729`) — the `?? 1` arm is now
  unreachable on the live path. A farm whose only truck is broken dispatches zero
  truck operations, as `lat.md/scheduler.md#Capacity` promises.

## What is broken or missing

- **Empty-fleet machine floor can read as a phantom slot (finding L2).** A farm
  with zero machines still reports `machines: 1`
  (`capacity.ts:391-394`), even though dispatch binds no machine
  (`scheduler/index.ts:1272-1274`). It is a disclosed legacy floor, not a live
  slot, but the agent cannot tell that from the readout.
- **Reserved hours remain caller-pinnable (finding L1).** `capacity.ts:386` keeps
  `base.overheadReserveHours` for any caller that supplies one; not a default
  value, but the only field the derivation does not overwrite.

## Fix

- Label the empty-fleet floor as a separate `legacyMachineFloor` field rather than
  counting it in `machines` (`capacity.ts:391-394`).
- Strip `overheadReserveHours` from the live base path
  (`src/farmbench/runner/dispatcher.ts:411, 468`).
