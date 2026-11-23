# Stage 6 — System order

`CANONICAL_SYSTEM_ORDER` is not perturbed by any flag, no realism system enters a standard tick, and the divergence assertion fires loudly when a system set is tampered with. This stage passes.

## Contract and live chain

- `CANONICAL_SYSTEM_ORDER` (`src/farmbench/engine/tick.ts:18-35`) lists `clock, climate, events, scheduler, agronomy, livestock, apiary, aquaculture, machinery, labor, markets, supplyShocks, competitors, finance, scoring, observation`. `lat.md/simulation.md#Tick ordering` and `lat.md/design-decisions.md#Comparability contracts` define it as the frozen order.
- `runTick` (`:72-98`) takes `expected` and calls `assertSameSystemSet(systems, expected)` at `:79-81`, then `validateSystemOrder` (`:122-141`) rejects unknown/duplicate/out-of-order systems. `assertSameSystemSet` (`:105-119`) compares by name and throws on missing or extra entries.
- `endPhase` (`src/farmbench/engine/facade.ts:232-289`) supplies `standardSystemNames(defaultOptions)` as the expected set when callers omit systems (`:263-265`); `createSession` does the same in the dispatcher (`src/farmbench/runner/dispatcher.ts:414-415`). Neither consults spatial flags or cell size.

## `--seed 1` probe results

- Implicit and explicit standard resolve to the identical 12-name set: `climate, events, scheduler, agronomy, livestock, apiary, aquaculture, machinery, labor, markets, competitors, finance`.
- Session-level systems (built by `createSession`) are also identical between the two arms.
- `rulesetId:'realism_v1'` adds `supplyShocks` (13 names) because `catalogSystemOptions` supplies that hook — an intended realism-only physics difference, not a standard-flag effect.
- No realism-named system (`gridTick`, `zones`, `cohort`, `individual`) appears in the standard set.
- Forged divergence probe: appending `supplyShocks` to the standard names throws `tick systems must match the expected set exactly; missing [], extra [supplyShocks]`; omitting `markets` throws `missing [markets], extra []`. So a silent physics change would break loudly as documented.

## What works / what is broken

- Works: order is fixed, the expected-set contract is shared by facade and dispatcher, and the assertion is live on every standard tick. Explicit standard flags cannot append a realism system.
- Note: `supplyShocks` and `competitors` are optional slots in `CANONICAL_SYSTEM_ORDER`; here `competitors` is present in both arms and `supplyShocks` only in realism. That asymmetry is driven by `catalogSystemOptions`' ruleset branch, not by the presence of an explicit standard flag.
- Any fix to Stage 4 must preserve this: moving `rulesetId` off hashed state must not cause `endPhase`/`createSession` to lose the ruleset when selecting `catalogSystemOptions`.
