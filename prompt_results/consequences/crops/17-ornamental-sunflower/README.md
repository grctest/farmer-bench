# Consequence audit — ornamental sunflower (`sunflower_flowers`)

## Scope
The annual repeat-cut ornamental sunflower crop (`sunflower_flowers`, 3 cuts/yr,
`fs25_boosted` pollination, 8 stems/bunch). Strictly distinct from oilseed
`sunflower`.

## Run identity
- seed `1` (2, 3); `standard`; "standard diversified farm"; `full`; `herd`; `baseline`; `standard`; `pragmatist`
- horizon `365` days (`730` for year-boundary); `realism_v1` where zone/weather/pollination matters
- **Runtime behaviour: not re-probed.** No probe/tests/lint/typecheck/lat CLI.

## Overall verdict
**Fully functional (technical) / Partially functional (economic).**

**Original verdict -> enhanced verdict: Fully functional (technical) / Partially functional (economic) -> unchanged.**

**Enhancement pass:** three findings re-verified against current source - 1 confirmed, 2 corrected,
0 invalidated, 1 new. OS-01's frost authority was corrected (bloom kill uses a 0 °C default, not
the disclosed +2 °C planting value), OS-03's hive-cost fix was retargeted, and NEW-01 records that
nutrient/residue settlement uses field-total pounds as a per-acre yield. Runtime not re-probed.

The cut loop is the same verified shared path as cut flowers
(`applyFlowerHarvestCompletion`, `src/farmbench/engine/crop-completion.ts:1368`):
window/cycle re-check (`:1390`), cooler gate (`:1445`), bunch minting (`:1507`),
`cutsThisYear` increment (`:1518`), regrowth reset or final-cut history (`:1560`),
and per-bunch value `base_price × valueFactor × bookedHoursFactor` (`:1531`).

No oilseed alias was found: `ROTATION_PATHOGEN_HOST_GROUPS` maps
`sunflower_flowers: 'sclerotinia'` (`src/farmbench/engine/crop-quality.ts:1626`)
separately from `sunflower` (`:1624`); bee sensitivity is keyed per crop
(`src/farmbench/engine/bees.ts:646`); and `yield.ts:235` returns the flower crop id
distinctly. Frost hardiness is provisional (`sunflower_flowers: 2 °C`,
`src/farmbench/engine/water-rights.ts:1176`, `FROST_HARDINESS_PROVISIONAL_CROP_IDS`
`:1193`).

## Technical-support result
Fully functional on the traced paths.

## Economic result
Partially functional: `fs25_boosted` pollination is priced through the bee path,
but hardiness is provisional and the demand cap can strand surplus.

## Files
`gate-01..gate-10`, `causal-chain-matrix.md`, `findings-and-fixes.md`, `verification.md`.
