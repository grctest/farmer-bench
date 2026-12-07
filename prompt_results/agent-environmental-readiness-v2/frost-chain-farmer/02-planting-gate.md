# Stage 2 — Planting gate

Does the frost-tender planting gate actually block or condition sowing, with
the crop list reachable?

## What works

- `frostPlantingGate` (`water-rights.ts:1230`) returns `{gated, requiresOverride,
  failedStandRisk, warnings}` for any crop in `FROST_TENDER_CROPS`, using the
  crop's hardiness (`PLANTING_FROST_HARDINESS_C`) and a +3 °C protection-buffer
  decision threshold. Non-tender crops pass ungated.
- The tool refuses to book without an override when `requiresOverride`
  (`registry-work-order-planting.ts:1450-1462`), so the gate is a real block,
  not a notice.
- Overriding is not free: `plantingFrostStandFails` (`work-order-planning.ts:354`)
  draws on the isolated `planting.frost` stream against the gate's
  `failedStandRisk` (0.65 severe / 0.3 moderate), so planting into forecast
  frost can fail the stand.
- The tender list is reachable: `FROST_TENDER_CROPS` (`water-rights.ts:1202`) is
  exported and shadows `FROST_CROP_HARDINESS_C`.

## What is broken or missing for an AI agent

- **Two tender lists can drift.** `weather.ts:49-56` defines a private
  `FROST_TENDER_CROPS` that "mirrors" the water-rights list but contains only
  five crops (pumpkin, dry_bean, potato, corn_early, sugar_beet), while
  `water-rights.ts` includes oats, barley and the ornamental/perennial entries.
  `frostHarvestGate` uses the weather list; `frostPlantingGate` uses the
  water-rights list. A crop can be gated at planting but not at harvest (or
  vice versa).
- **The gate is regional-weather driven** (see Stage 1), so it can miss a field
  frost pocket.
- **The gate uses the crop's planting hardiness, not its current stage.** The
  `hardinessC` argument lets a caller override, but the default is the planting
  table, which may not match post-emergence hardiness (`hardinessThresholdC`).

## Fix

1. Import `FROST_TENDER_CROPS` from `water-rights.ts` in `weather.ts` instead of
   duplicating it (this is the remaining half of the documented C-05).
2. Feed field-local forecast temperature into the gate.
3. Document the relationship between the planting hardiness table and the
   post-emergence hardiness table.
