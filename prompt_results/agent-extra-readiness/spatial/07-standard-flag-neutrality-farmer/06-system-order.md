# 6 — System order

`CANONICAL_SYSTEM_ORDER` is unchanged by any flag, and no realism system is appended to a standard tick.

- `[SOURCE]` `src/farmbench/engine/tick.ts:26-43` fixes 16 slots: `clock, climate, events, scheduler, agronomy, livestock, apiary, aquaculture, machinery, labor, markets, supplyShocks, competitors, finance, scoring, observation`. `[PROBE]` read back exactly this order.
- `[PROBE]` `standardSystemNames()` = `['climate','scheduler','agronomy','aquaculture','machinery','labor','markets','finance']` — eight physics slots; `clock` is advanced by `runTick`, `scoring`/`observation` are reporting passes.
- `[SOURCE]` `runTick:80-106` advances the clock first, passes the pre-advance clock as `completedClock`, runs systems in order, then checks invariants. `assertSameSystemSet:113-127` throws on missing/extra names when `expected` is supplied; `validateSystemOrder:130-148` rejects unknown/duplicate/out-of-order systems. `[SOURCE]` `endPhase` (`facade.ts:268+`) passes `standardSystemNames(defaultOptions)` as `expected` and caches systems by catalog hash/competitor/ruleset — flag selection changes the *assembly options*, never the *slot list*.
- `[SOURCE]` The grid tick is nested inside the `agronomy` system (`agronomy.ts:1652`), not a separate slot, so no flag can append a realism tick system.

**Works:** system-set divergence fails loudly as documented (`lat.md/simulation.md#Tick ordering:19-23`). **Broken for an agent:** the order is not exposed in observation, so it cannot preflight a comparability assumption. **Fix:** add a read-only tool returning `systemOrder` and `expectedSet` for the current run, especially when realism is selected.
