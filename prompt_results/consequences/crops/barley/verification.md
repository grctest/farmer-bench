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

## Enhancement pass

Re-read: the prompt (`prompts/consequences/crops/11-barley.md`), `lat.md/crops.md`, all ten gate
documents, the causal-chain matrix and the cited source symbols.

Re-verified (source-verified):
- `MALTING_PROTEIN_BAND_PCT = { min: 9, max: 12.5 }` (`crop-quality.ts:1862`), consumed at
  `crop-quality.ts:1919-1922`; the `crop-nutrients.ts:130` comment matches it (B1 corrected).
- `maltingBarleyQuality` gates (`crop-quality.ts:1888-1937`), `germinationDecayPctPer30Days`
  (`:2145-2153`), `decayedGerminationPct` (`:2156-2167`) and the settlement re-derivation
  (`cropQualityRefusal`, `:2312-2350`).
- `grainGradeAfterStorageDays` (`:2782-2808`) ages a malting lot to feed at 180 effective days and
  sample at 365.
- Catalog `barley.json` (GDD 4/28/1100, 95 bu/ac, 450¢/bu, 90 lb/ac, 0.85 stand, flags, N 80).
- Settlement gate, moisture dock and malting premium (`market-sale-paths.ts:474`, `:658-671`,
  `:713-714`).

Could not re-verify:
- Runtime behaviour: **not re-probed** (seed 1 / standard / 365-730 days). The 95 bu/ac lot at
  450¢/bu and the dispatcher malting premium remain arithmetic-only claims.

Queries used: grep `MALTING_PROTEIN_BAND_PCT`, `MALTING_PREMIUM_CENTS_PER_BU|
MALTING_FEED_DISCOUNT_CENTS_PER_BU`, `decayedGerminationPct`, `germinationPct:`,
`grainGradeAfterStorageDays`; reads of `crop-quality.ts` (1480-1599, 1880-1959, 2135-2174,
2300-2359, 2760-2808), `crop-nutrients.ts` (120-144), `market-sale-paths.ts` (620-740),
`markets-specialty.ts` (1440-1549), `catalog/data/crops/barley.json`.

Evidence-class summary: source-verified for both findings; committed-artifact for catalog
thresholds; runtime-probed: 0; historical: 0.

## Fixed identity

seed 1, ruleset `standard`, opening scenario "standard diversified farm", observability `full`,
livestock detail `herd`, perturbation `baseline`, difficulty `standard`, stance `pragmatist`,
horizon 365 days (730 for rotation/Fusarium and year-boundary claims), `realism_v1` for zone/weather
seams.
