# Verification — canola

## Verified (source-verified)

- Catalog values (`canola.json`): 5.5 lb/ac, 0.65 stand, 60 bu/ac, 1,050¢/bu, water peak
  `flowering`, pollination `fs25_boosted`.
- Ky `{ overall: 0.95, flowering: 1.2 }` and stage map (`yield.ts:202`, `:266`).
- Legume +2% quality credit excluded (`crop-quality.ts:629`, `:665`, `field-history.ts:69`).
- `LEGUME_N_CREDIT_LB_AC` keys exclude canola (`crop-zones.ts:174`).
- Hive requirement/sensitivity (`bees.ts:628`, `:650`).
- Pod-shatter curve and its two call sites (`crop-quality.ts:2079`, `crop-completion-harvest.ts:601`,
  `:1155`).
- Oilseed handling profile (`grain-handling.json:138`) and settlement gate
  (`market-sale-paths.ts:474`).

## Not verified

- Runtime behaviour is **not re-probed**.
- Exact planting population caller, specialty-oil outlets, harvest horizon and 365/730-day rollover.

## Queries used

`rg` over `src/farmbench` for: `canola`, `canolaShatter`, `shatter`, `LEGUME`, `legumeNCreditForCrop`,
`pollinationSensitivity`, `settledLotPriceCents`, `WATER_STRESS_KY`.

## Evidence-class summary

source-verified (code + catalog); committed-artifact (catalog thresholds); runtime-probed: none;
historical: none relied upon.

## Enhancement pass

Re-read: the prompt (`prompts/consequences/crops/08-canola.md`), `lat.md/crops.md`, all ten gate
documents, the causal-chain matrix and the cited source symbols.

Re-verified (source-verified):
- C1: `shatterLossFactor` at `crop-completion-harvest.ts:601` and the canola exposure factor
  `(1 - canolaShatter/100)` at `:1155` (with `canolaShatterPct` at `crop-quality.ts:2079-2090`,
  max 25%) both reduce harvested canola yield.
- C2 is **invalidated**: `seedPopulationForCrop` (`catalog/seed-populations.ts:229-265`) derives
  the final stand from the catalog seed rate and `typical_final_stand_fraction`; canola's target
  population flows through `crop-completion.ts:1031-1034` and `1119-1123`.
- Catalog `canola.json`: 5.5 lb/ac, 0.65 stand, 60 bu/ac, 1,050¢/bu, `fs25_boosted`, flags.
- Ky `{ overall: 0.95, flowering: 1.2 }` (`yield.ts:202`) and stage map (`yield.ts:266-271`);
  hive sensitivity (`bees.ts:628`) is called through `agronomy-field-weather.ts:17`.
- Legume-credit exclusion (`crop-quality.ts:629,665`; `field-history.ts:69`).

Could not re-verify:
- Runtime behaviour: **not re-probed** (seed 1 / standard / 365-730 days). Speciality-oil
  outlets, harvest horizon and year rollover remain unexecuted.

Queries used: grep `fs25_boosted`, `pollinationFactor(`, `decayedGerminationPct`,
`canolaShatterPct`, `LEGUME_N_CREDIT_LB_AC`, `seedPopulationForCrop`; reads of
`crop-completion-harvest.ts` (570-629, 1090-1179), `crop-quality.ts` (2060-2109, 1640-1660),
`yield.ts` (192-211, 255-274), `catalog/seed-populations.ts` (220-269),
`catalog/data/crops/canola.json`.

Evidence-class summary: source-verified for C1 and the C2 invalidation; committed-artifact for
catalog rows; runtime-probed: 0; historical: 0.

## Fixed identity

seed 1, ruleset `standard`, opening scenario "standard diversified farm", observability `full`,
livestock detail `herd`, perturbation `baseline`, difficulty `standard`, stance `pragmatist`,
horizon 365 days (730 for year-boundary claims), `realism_v1` for crusting/small-seed storage seams.
