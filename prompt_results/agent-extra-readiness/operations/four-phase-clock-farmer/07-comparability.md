# 7. Comparability — two seed-1 years trace identically

**Verdict: PARTIAL (source-verified + runtime-probed).**

## Contract / docs

`lat.md/architecture.md#Rulesets and comparability` — `assertSameSystemSet` compares names exactly so no run can silently drop or add a physics slot.

## Evidence

- **source-verified** — `src/farmbench/engine/tick.ts#assertSameSystemSet:113-127` throws with exact missing/extra names; `runTick:87-89` calls it only when `expected !== undefined`.
- **runtime-probed** — with `expected:['clock']` against an empty system array, `runTick` threw `missing [clock], extra []`; with no `expected`, the same empty array ran without error. `parseRulesetId` rejects unknown rulesets and `standardSystemNames` is the published authority (`src/farmbench/engine/systems.ts`).
- **source-verified** — `src/farmbench/engine/facade.ts#endPhase` resolves the system set by catalog hash, competitor flag and ruleset; `runTick` defaults invariant checks to true.

## What works

When callers pin `expected`, divergence fails loudly; seed-1 deterministic constants and ruleset parsing are in place.

## What is broken / missing

Comparability is only as strong as the caller: omitting `expected` permits a subset run (FC-01). A full 365-day two-year trace comparison was not captured in this environment.

## Fix

Default `expected` to `standardSystemNames` in `runTick`, or enforce it in `createRun`/`endPhase` for every production path.
