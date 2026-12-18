# Configuration, ruleset, and system order

Docs: `lat.md/architecture.md#Rulesets and comparability`; `lat.md/simulation.md#Tick ordering`; `lat.md/design-decisions.md#Realism behind data presence`, `#Comparability contracts`.

Source: `src/farmbench/engine/run-config.ts`, `tick.ts`, `systems.ts`, `src/farmbench/engine/facade.ts`.

## Runtime-probed (seed 1)

- `SPATIAL_DEFAULTS = { cellM: 1, zonesEnabled: true, gridEnabled: true }`; `resolveSpatialConfig()` returns exactly that.
- `resolveSpatialConfig({cellM})` accepts 1, 5 and 10 and throws `RangeError: spatial.cellM must be one of 1, 5, 10.` for 2, 0, -1 and 7.5 (`run-config.ts:112-126`).
- `resolveLivestockDetail()` returns `individual`; it accepts `herd`/`cohort`/`individual` and throws `RangeError` for anything else (`run-config.ts:128-140`).
- `createRun({seed:'1'})` stamps `runConfig = { rulesetId: 'realism_v1', spatial: {1,true,true}, livestock: { detail: 'individual' }, difficulty: 'standard', observability: 'full', ... }` - one ruleset, no switch.
- Two `createRun` calls with the same seed produced the same `stateHash` (`c6bca774...`); seed `2` produced a different hash.
- `assertSameSystemSet` rejects a subset and an extra system with `TypeError: tick systems must match the expected set exactly`, and accepts the exact set (`tick.ts:127-147`).
- `CANONICAL_SYSTEM_ORDER` has sixteen slots: `clock, climate, events, scheduler, agronomy, livestock, apiary, aquaculture, machinery, labor, markets, supplyShocks, competitors, finance, scoring, observation` (`tick.ts:26-43`). The opening `standardSystemNames()` set is the subset whose state/hooks exist (`climate, scheduler, agronomy, aquaculture, machinery, labor, markets, finance`); `runTick` still validates the assembled set against the exact expected names.
- Opening field: two zones and a `gridRef` (`{cellM:1, widthCells:200, heightCells:809, chunkCells:64}`).

## Source-verified

- `resolveRunConfig` always resolves `rulesetId: 'realism_v1'` and `livestock: { detail: 'individual' }`; there is no ruleset or compounding selection in `RunConfigSelection` (`run-config.ts:202-250`).
- `runTick` advances the clock first, passes the pre-advance clock as `completedClock`, rejects unknown/duplicate/out-of-order systems through the private order validator, and checks invariants by default (`tick.ts#runTick`; `lat.md/simulation.md#Tick ordering`).
- `gridTickEnabled` is data-presence based (a field with both `gridRef` and `zones`), so an absent seam returns the state by reference (`spatial/grid-tick.ts`).
- `applyRunConfigToState` stores the resolved config on `state.runConfig` (`run-config.ts:405-467`), which is why the livestock tick reads `individual` (see [livestock-detail-and-persistence.md](livestock-detail-and-persistence.md)).

## Verdict

**Guarded:** one ruleset, invalid values rejected, divergent system sets throw, same seed hashes identically.
