# 05 — System-set invariance

**Question:** trace `assertSameSystemSet`; confirm the pivot does not change the tick-system set.

## Contract (lat.md)

- `lat.md/simulation.md#Tick ordering`: `CANONICAL_SYSTEM_ORDER` fixes sixteen slots; callers
  assemble systems via `createStandardSystems` and assert completeness via
  `standardSystemNames`; when `expected` is supplied to `runTick`, `assertSameSystemSet` demands an
  exact name match (no subsets, no extras) and throws on divergence.
- `lat.md/design-decisions.md#Comparability contracts`: the single frozen system set is part of
  the comparability contract.

## Live caller chain

1. `createSession` sets `session.systems = createStandardSystems(systemOptions)` and
   `session.expectedSystems = standardSystemNames(systemOptions)` (`dispatcher.ts:479-480`).
   Neither takes `state` or `activeDomains`, so a pivot cannot alter them.
2. `advanceSessionPhase` calls `endPhase(run, session.systems, session.expectedSystems)`
   (`src/farmbench/runner/phase-advance.ts:116`).
3. `facade.endPhase` resolves `resolvedExpected` (`facade.ts:330`) and calls
   `runTick(run.state, resolvedSystems, {seed}, resolvedExpected, {validate})` (`facade.ts:344`).
4. `runTick` calls `assertSameSystemSet(systems, expected)` before advancing anything
   (`src/farmbench/engine/tick.ts:91`; definition at `:132`), then `validateSystemOrder`.

## What works (runtime-probed, seed `"1"`)

- Pre-pivot 13-system set (the always-on slots for this catalog):
  `climate, events, scheduler, agronomy, livestock, apiary, aquaculture, machinery, labor, markets,
  supplyShocks, competitors, finance`.
- Post-pivot `get_observation().systems` is byte-for-byte the same 13 names, and stays the same
  after the pivot and across 9 phase advances (4 simulated days).
- The system set does not gain or lose a slot when `apiary`/`bees` activate: the apiary system is
  present from tick 0 regardless of colony count.
- `bun test tests/unit/engine/tick-completeness.test.ts` passes, including
  `assertSameSystemSet rejects missing and extra systems` and
  `facade endPhase asserts the exact default assembly`.
- `assertSameSystemSet` is not dead: it is invoked on every live dispatcher phase advance.

## What is broken or missing for an AI agent

- Nothing broken for this lens: the fixed system set is enforced on the real phase-advance path,
  and a pivot cannot silently change it.
- Note for multi-system audits: `assertSameSystemSet` compares names only (by design), so a
  differently configured instance of the same slot still satisfies the contract — this is what
  keeps overrides comparable and is not a defect.

## How to fix

- No fix required.

## Evidence

- `source-verified`: `tick.ts:83,91,132`; `facade.ts:330,344`; `phase-advance.ts:116`;
  `dispatcher.ts:479-480`; `systems.ts:210,231`; `dispatcher.ts:1585` (exposes system names).
- `runtime-probed`: `/tmp/probe-pivot-full.seed1.ts` (seed `"1"`), outputs in
  [verification.md](verification.md).
- Unit tests: `tests/unit/engine/tick-completeness.test.ts` (7 pass),
  `tests/unit/engine/tick.test.ts` (6 pass).

