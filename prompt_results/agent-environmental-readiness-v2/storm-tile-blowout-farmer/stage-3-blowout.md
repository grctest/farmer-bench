# Stage 3 — Blowout

Question: does a blowout actually reduce drainage capacity?

## Design intent

`lat.md/land-water.md` defines blowout as a real capacity loss, not an advisory flag.

## What works (source-verified + runtime-probed)

- `applyTileBlowout` (`tile-drainage.ts:562-578`) sets `tileBlowout: true`, cuts `tileCondition` ×0.6 (`:573`) and `waterwayCondition` ×0.7 (`:574`), and returns a priced repair bill (`tileBlowoutRepairCostCents`, `:552-559`, 8% of install cost).
- `effectiveDrainageCoefficientMmPerDay` (`:178-193`) applies a 0.15 blowout factor; **runtime-probed** effective drainage fell to 0.70 mm/day on a blown, previously-controlled field vs 7.02 after repair.

## What is broken / missing for an AI agent

- **F-04:** the blowout also writes `outletBlocked: false` (`tile-drainage.ts:572`) with no notice, silently destroying a controlled-outlet / water-table-retention setting that took a prior tool call and day-stamp to establish.
- `waterwayCondition` drops to 0.7 and is not restored by the later repair (see stage 4) — runtime-confirmed this pass.

## How to fix

Preserve `outletBlocked` (or emit a `TILE_BLOWOUT` message that names the lost setting) in `applyTileBlowout`, and restore `waterwayCondition` in `repairTileBlowout`.

## Renewal (current source)

Renewed 2026-11-30 by source trace only — no live provider, no full test suite. This stage is **functional with documented gaps** against current source: `applyTileBlowout` (`tile-drainage.ts:562-578`) sets `tileBlowout: true`, cuts `tileCondition` ×0.6 (`:573`) and `waterwayCondition` ×0.7 (`:574`), and returns a priced repair bill (`tileBlowoutRepairCostCents`, `:552-559`, 8% of install cost). Governing symbols re-verified in `src/`: `blowoutProbabilityForField`, `runoffForField`. Leading caveat: [High] the profit lens prices soil fertility, direct repair can charge twice and repair never restores the waterway.
