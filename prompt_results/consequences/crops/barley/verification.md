# Verification — barley

## Verified (source-verified)

- Catalog values (`barley.json`): 95 bu/ac, 450¢/bu, water peak `heading`, flags
  `stubble_crop`/`storage_sensitive`/`straw_yielding`.
- Ky `small_grain { overall: 1.0, boot_anthesis: 1.3 }` and stage map (`yield.ts:198`, `:263`).
- `maltingBarleyQuality` band/moisture/germination/DON gates (`crop-quality.ts:1888`–`1937`).
- `germinationDecayPctPer30Days` (`crop-quality.ts:2145`).
- Grain handling profile (`grain-handling.json:94`).
- Settlement gate, malting premium and barley moisture dock (`market-sale-paths.ts:474`, `:659`,
  `:713`).

## Not verified

- Runtime behaviour is **not re-probed**.
- The numeric value of `MALTING_PROTEIN_BAND_PCT` (search tool did not return it in this pass).
- Barley alerts, harvest horizon and 365/730-day rollover.

## Queries used

`rg` over `src/farmbench` for: `maltingBarleyQuality`, `MALTING_PROTEIN_BAND_PCT`, `shatter`,
`germinationDecay`, `settledLotPriceCents`, `WATER_STRESS_KY`.

## Evidence-class summary

source-verified (code + catalog); committed-artifact (catalog thresholds); runtime-probed: none;
historical: none relied upon.

## Fixed identity

seed 1, ruleset `standard`, opening scenario "standard diversified farm", observability `full`,
livestock detail `herd`, perturbation `baseline`, difficulty `standard`, stance `pragmatist`,
horizon 365 days (730 for rotation/Fusarium and year-boundary claims), `realism_v1` for zone/weather
seams.
