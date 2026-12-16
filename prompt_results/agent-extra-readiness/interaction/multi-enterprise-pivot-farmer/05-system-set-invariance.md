# Stage 5 - System-set invariance

**Verdict:** WORKS
**Evidence:** source-verified; runtime-probed: none.

## What works

- `createStandardSystems` assembles from catalog options only and never reads
  active domains or farm state (systems.ts:152-220).
- `endPhase` derives the expected names from the same catalog options
  (facade.ts:304-328), and `runTick` enforces an exact match
  (`assertSameSystemSet`, tick.ts:90-92, 127-141).
- `validateSystemOrder` rejects out-of-order systems (tick.ts:144-162).

## What is broken or missing

- Invariance is relative to the catalog, not absolute: the `livestock` and
  `apiary` slots exist only when their catalogs are passed
  (systems.ts:138-140), which the facade always does today (facade.ts:306-307).
  A pivot cannot change this because catalogs are fixed per run, but nothing
  tests "system names equal before and after a pivot".
- The comparator checks names, so a differently configured system in the same
  slot (for example a competitor system with new rivals) passes - correct, but it
  means "same set" is not "same behaviour".

## Fix

- Add a unit test: create a run, record `standardSystemNames(...)`, apply a
  herd + apiary + machine purchase, recompute - assert identical list. It will
  pass today and pin the contract.
