# Stage 6 - State validity

**Verdict:** WORKS
**Evidence:** source-verified; runtime-probed: none.

## What works

- The pivot tools run through the dispatcher, which commits only a validated replacement state (dispatcher guard chain, `lat.md/tools.md#Dispatcher sessions`).
- At Night close (or `validateAlways`), `endPhase` calls `assertStateInvariants`
  and `assertDomainCapabilities` before the tick (facade.ts:329-335), so a
  half-written enterprise seam is rejected at the phase boundary.
- `assertNoCatalogReferences` runs at each facade transition (facade.ts:303, 345), so a pivot cannot persist catalog objects into state.
- `src/farmbench/engine/state/invariants.ts#assertStateInvariants` covers the herd, apiary, machinery, structure and extended-system seams (see `lat.md/invariants.md`).

## What is broken or missing

- Validation is Night-close by default: an invalid mid-day pivot can persist until Night, and the observation advertises it meanwhile.
- The invariant hub validates structures, not economic coherence: it cannot notice that the plan now claims an enterprise the farm does not have.

## Fix

- Run the hub after each state-committing tool (the dispatcher already validates schema and idempotency) or at least after every pivot-class tool, and cross-check the plan's enterprise keys against active domains as an advisory alert.
