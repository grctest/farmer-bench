# Stage 5 — System-set invariance

Persona step: confirm the pivot does not change the tick-system set.

## Source-verified

`src/farmbench/engine/systems.ts#createStandardSystems` (165–230) builds systems from options (`events`, `animals`, `apiary`, `equipment`, `crops`, `grainHandling`, `competitors`, `supplyShocks`, run-config-derived hooks). It never reads `activeDomains` or `domainCapabilityMap`. `standardSystemNames` (144–162) mirrors those same conditionals. Consequently a pivot that adds herds/colonies/machines cannot add, drop or reorder TickSystem slots — the catalog options are fixed for the run.

`src/farmbench/engine/tick.ts#assertSameSystemSet` (113–127) compares `systems.map(name)` to `expected` exactly (no subsets/extras) and is called from `runTick:87-89` whenever `expected` is supplied. `src/farmbench/engine/facade.ts#endPhase` supplies `expected` via `standardSystemNames(defaultOptions)` only when callers pass no explicit `systems` (300–302). `createRun` and `restoreRun` call `assertDomainCapabilities` (facade.ts:187, 247) and `endPhase` re-calls it on validated ticks (308) — so a misconfigured domain fails closed independently of the system set.

## What works / what is broken

- **Works**: system-set invariance is structurally guaranteed by construction; `assertSameSystemSet` is live with a real caller chain (`facade.ts#endPhase` → `tick.ts#runTick`).
- **Broken / missing**: `assertSameSystemSet` is not invoked on a state diff at pivot time; it only compares the assembled system array against the expected array. If a caller supplies explicit `systems`, `expected` is undefined and the assertion is skipped (only `validateSystemOrder` runs). A mis-wired caller could pass a different set and bypass set invariance while still passing order validation.
- **Fix**: in `facade.ts#endPhase`, derive `resolvedExpected` from `standardSystemNames(defaultOptions)` even when explicit `systems` are supplied (or require callers to pass `expected`), so set equality is enforced on every tick. Keep `assertDomainCapabilities` call as-is.
