# 04 — Perennial bearing and rotation memory

**Result: HELD (source-verified only). Evidence label: source-verified** (no runtime probe).

## Design intent

`lat.md/crops.md#Orchard and perennial husbandry`: juvenile → bearing transition, bounded yield history.

## Observed implementation

- `src/farmbench/engine/perennial-blocks.ts:713` — `perennialBlockFactor(field, clock, seed)` derives the bearing factor; `:420` — `recordBlockYield(...)` accumulates a block's recorded yield.
- `:489` uses the factor in the harvest path and `:513` records the yield; `:794-805` maps annual crop stands to the factor through `perennialBlockFactor`.
- `src/farmbench/engine/crop-quality.ts` — rotation-memory/quality state persists on lots and fields; `src/farmbench/engine/observe.ts` publishes quality views.

## Assessment

Perennial factor and yield recording are present and wired through the harvest path. No runtime probe confirmed a juvenile→bearing transition across a year boundary.
