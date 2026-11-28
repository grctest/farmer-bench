# Stage 6 — System order

`src/farmbench/engine/tick.ts#CANONICAL_SYSTEM_ORDER:26-43` is unchanged: 16 slots from `clock` through `observation`, with scoring and observation as reporting passes. `[SOURCE][RUNTIME]`

## Divergence guard

`runTick:80-106` calls `assertSameSystemSet(systems, expected)` when `expected` is supplied (`:87-89`), then `validateSystemOrder(systems)` (`:90`), then runs systems in order and asserts invariants (`:102-104`). `assertSameSystemSet:113-127` throws on any missing or extra name; `validateSystemOrder:130-149` throws on unknown, duplicate, or out-of-order systems. `[SOURCE]`

## `--seed 1` probe [RUNTIME]

The canonical order was read directly from the running module and matched the doc order exactly (clock, climate, events, scheduler, agronomy, livestock, apiary, aquaculture, machinery, labor, markets, supplyShocks, competitors, finance, scoring, observation).

## Verdict

PASS — no flag appends a realism system to a standard tick, and a silent set divergence throws.
