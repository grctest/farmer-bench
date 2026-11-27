# Engine truth wins

**Verdict: guarded.** Zone commits and prices read persisted state, not an observed raster summary.

## Intent

Prompt §3.2 requires zone commits and prices to read the persisted grid/field truth; `lat.md/tool-plumbing.md#Live grid summary` says the summary is advisory.

## Reality (source-verified)

- `src/farmbench/engine/scheduler/zone-commit.ts:61-176` — `commitZone(order, zoneId, state, ...)` reads `order.zones`, `zone.acres/order.acres`, and the field object passed in state; it never accepts a raster, checksum or `zoneMoistureMm` argument. It throws on incomplete zones and dedupes via `order.committedZones`.
- `src/farmbench/engine/spatial/grid.ts` and `grid-tick.ts` own the persisted grid entry (`gridEntryFor`, `gridMoistureMean`); the grid summary in `tools/registry/grid.ts:50-74` is a projection *from* those helpers, never an input to them.
- `src/farmbench/engine/market-sale-paths.ts#settledLotPriceCents:205-320` prices from lot state, grade and market quote; no raster-derived term appears in `SettledLotPricingInput` (`:169-182`).

## Observed

Source-verified only; no zone-commit/sale runtime probe was run in this audit.

## Classification

**Guarded.** No caller-supplied raster can reach `commitZone` or `settledLotPriceCents`; the only path from a raster to state is the engine's own grid tick.

## Fix pointer

See `findings-and-fixes.md` for the §4 citation correction.
