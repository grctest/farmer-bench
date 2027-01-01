# Invariant 5 — System order

**Verdict: PASS when `expected` is supplied; conditional otherwise** (`runtime-probed` + `source-verified`).

## Intent (docs)

- `lat.md/simulation.md#Tick ordering`: `CANONICAL_SYSTEM_ORDER` fixes the 16-slot order; `validateSystemOrder` rejects unknown, duplicate or out-of-order systems; `assertSameSystemSet` demands an exact name match; a silent divergence throws.
- `lat.md/architecture.md#Rulesets and comparability`: `tick.ts#assertSameSystemSet` rejects added or dropped systems, keeping no-op, provider and shock runs physically comparable.

## Source verification

- `src/farmbench/engine/tick.ts#CANONICAL_SYSTEM_ORDER` (line 26) = `clock, climate, events, scheduler, agronomy, livestock, apiary, aquaculture, machinery, labor, markets, supplyShocks, competitors, finance, scoring, observation`.
- `src/farmbench/engine/tick.ts#runTick` (line 83): if `expected !== undefined`, calls `assertSameSystemSet(systems, expected)`; then `validateSystemOrder(systems)` (unknown/duplicate/out-of-order); advances the clock first, runs systems, then summary invariants and (default) full invariants.
- `src/farmbench/engine/tick.ts#assertSameSystemSet` (line 132): requires exact set match; missing or extra throws `TypeError`.
- `src/farmbench/engine/systems.ts#standardSystemNames` (line 210) and `#createStandardSystems` (line 231) build the same 12-slot non-clock/non-reporting set; `facade.ts#endPhase` always supplies `standardSystemNames(defaultOptions)` as `expected` for the default assembled set.
- **Caveat:** when a direct caller passes a custom `systems` array without `expected`, `runTick` checks order/duplicates only and will run a subset (F4).

## Runtime probe

`createStandardSystems(catalogSystemOptions(...) + animals/apiary/crops/events/grainHandling)`:

- Assembled names: `climate, events, scheduler, agronomy, livestock, apiary, aquaculture, machinery, labor, markets, supplyShocks, finance` (12 non-clock/non-reporting slots; matches `standardSystemNames`).
- `assertSameSystemSet(systems.slice(1), expected)` → threw (missing slot).
- `assertSameSystemSet(systems, [...expected, 'bogus'])` → threw (extra slot).
- `runTick` with a swapped first pair → threw (out of order).
- `runTick` with a duplicated first system → threw (duplicate).

All four rejection paths behaved as documented.

## Conclusion

The canonical order and set-equality gate work on the default benchmark path. The only gap is that `runTick`'s set-equality check is optional for direct custom-system callers; record as a comparability-hardening fix (F4), not a current benchmark failure.

## Implementation status (2026-12-30)

F4 is fixed and verified — see [findings-and-fixes.md#Implementation status](findings-and-fixes.md#implementation-status): a non-empty `systems` list must now supply `expected` (exact match) or an explicit `allowPartialSystems: true` benchmark opt-out.
