# Stage 5 — Late dryness and shatter

Does late-season dry weather produce a shatter loss that reduces standing crop
before harvest?

## What is supposed to happen

`lat.md/crops.md` → "Planting timing and weather losses": dry weather after maturity drives shatter / pre-harvest loss that reduces the standing crop before the combine.

## What the code does

- `src/farmbench/engine/timing-curves.ts#shatterLossFactor(moisturePct, daysDelayed)`
  returns `max(0, 1 - daysDelayed * (0.004 + dryness * 0.01))` with
  `dryness = max(0, 20 - moisturePct)/20`.
- At harvest, `src/farmbench/engine/crop-completion-harvest.ts` lines 588-608:
  soybean uses a calibrated `soybeanShatterBushelsPerAcre` curve; every other
  crop uses `shatterLossFactor(harvestMoisturePct, daysDelayed)`; the factor
  multiplies `harvestedYield`.
- `daysDelayed` and `harvestMoisturePct` come from the harvest completion path
  (`harvest.ts#drydownMoisture` etc.).

## What works

- Shatter is a real multiplier on harvested bushels, and drier grain plus more delay increases loss.
- Soybean has a dedicated calibrated curve.

## Gaps for an AI agent

- **It is moisture/delay driven, not dryness driven.** The agent cannot see a
  "dry spell → shatter risk" projection; the loss is only realized at harvest
  from the current moisture and delay. Late-season dryness affects it only
  indirectly through drydown (F-04). [Enhancement pass: PARTIALLY STALE - canola
  and dry-bean shatter alerts with enabling tools now exist
  (`observe-alerts.ts:1325-1357`) and those crops have exposure curves
  (`crop-quality.ts:2070-2099`); corn/small grains still rely on the generic
  curve. F-04 regraded Medium -> Low.]
- The generic curve applies the same coefficients to every non-soybean crop,
  ignoring species differences in shatter (small grains vs corn vs canola).

## Fix direction

- Publish a standing-crop shatter risk (from moisture, days past maturity, and
  wind) before harvest, and give each crop a calibrated shatter profile.
