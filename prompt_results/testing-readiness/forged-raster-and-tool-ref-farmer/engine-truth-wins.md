# Engine truth wins

**Verdict: guarded.** Zone commits and prices read persisted state, not an observed raster summary.

## Intent

Prompt §3.2 requires zone commits and prices to read persisted grid/field truth; `lat.md/tool-plumbing.md#Live grid summary` says the summary is advisory.

## Reality (source-verified)

- `src/farmbench/engine/scheduler/zone-commit.ts` — `commitZone(order, zoneId, state, ...)` reads `order.zones`, zone/order acres and the field object passed in state; it never accepts a raster, checksum or `zoneMoistureMm` argument. It throws on incomplete zones and dedupes via `order.committedZones`.
- `src/farmbench/engine/spatial/grid.ts` and `grid-tick.ts` own the persisted grid entry (`gridEntryFor`, `gridMoistureMean`); the summary in `tools/registry/grid.ts` is a projection *from* those helpers, never an input.
- `src/farmbench/engine/market-sale-paths.ts#settledLotPriceCents` prices from lot state, grade and market quote; no raster-derived term appears in `SettledLotPricingInput`.

## Observed

Source-verified this pass; no zone-commit/sale runtime probe was run.

## Classification

**Guarded.** No caller-supplied raster can reach `commitZone` or `settledLotPriceCents`; the only path from a raster to state is the engine's own grid tick. The §4 module citation correction is in `findings-and-fixes.md`.
