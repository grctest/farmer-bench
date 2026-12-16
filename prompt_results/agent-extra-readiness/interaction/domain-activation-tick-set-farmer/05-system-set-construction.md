# Stage 5 - System-set construction

**Verdict:** WORKS-WITH-GAPS
**Evidence:** source-verified; runtime-probed: none.

## What works

- `src/farmbench/engine/systems.ts#createStandardSystems` (systems.ts:152-220)
  never reads `activeDomains`. It pushes systems from `StandardSystemOptions`
  only, so adding a herd or a colony cannot add or remove a tick system.
- `standardSystemNames` (systems.ts:131-149) returns exactly the names the
  assembler pushes, and `endPhase` passes that list as `expected`
  (facade.ts:326-328), so the two cannot drift within a run.
- The facade assembles options from the catalog, not from farm state
  (facade.ts:304-314): `animals`, `apiary`, `crops`, `events`, `grainHandling`
  and competitor presence.

## What is broken or missing

- The set is *catalog-invariant*, not literally *option-invariant*: `events`,
  `livestock`, `apiary`, `supplyShocks` and `competitors` are conditional on
  options. If a catalog omitted `apiary`, establishing bees could not add an
  apiary tick system, and `assertSameSystemSet` would still pass because the
  expected list is computed from the same options. The guarantee therefore rests
  on the shipped catalog always providing these tables, which the facade does
  today, rather than on a check that active domains are covered by systems.
- `standardSystemNames` is described in its own doc comment as the "single
  contract", yet it is derived from the same inputs as the assembler; it cannot
  detect a domain with no system.

## Fix

- Add a startup assertion that every domain `activeDomains` can report has a
  corresponding tick slot (or an explicit documented exemption), instead of
  relying on catalog completeness.
