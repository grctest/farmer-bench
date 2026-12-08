# Verification — pumpkin

## Verified (source-verified)

- Catalog values (`pumpkin.json`): 25,000 lb/ac, 4¢/lb, 1.5 lb/ac, water peak `fruit set`,
  `pollination_dependent`, pollination `strong`.
- `pumpkinFrostInjuryPct` (cap 40) and `pumpkinFrostGradeCeiling` (`crop-quality.ts:2122`, `:2132`),
  consumed at `crop-quality.ts:1072`, `crop-completion-harvest.ts:684`, `observe-alerts.ts:1422`.
- Hive requirement/sensitivity (`bees.ts:627`, `:650`).
- Produce handling profile (`grain-handling.json:248`).
- Pumpkin absent from `WATER_STRESS_KY` (`yield.ts:195`) and `waterStressCropIdFor` returns
  `undefined` (`yield.ts:236`–`245`).
- `clearWetClockIfDry` excludes produce (`drying.ts:126`).
- Settlement gate (`market-sale-paths.ts:474`).

## Not verified

- Runtime behaviour is **not re-probed**.
- Chilling-injury clock, holding-life consumer, specialty contract outlets, harvest horizon and
  365-day rollover.

## Queries used

`rg` over `src/farmbench` for: `pumpkin`, `pumpkinFrost`, `pollinationSensitivity`,
`clearWetClockIfDry`, `settledLotPriceCents`, `WATER_STRESS_KY`.

## Evidence-class summary

source-verified (code + catalog); committed-artifact (catalog thresholds); runtime-probed: none;
historical: none relied upon.

## Fixed identity

seed 1, ruleset `standard`, opening scenario "standard diversified farm", observability `full`,
livestock detail `herd`, perturbation `baseline`, difficulty `standard`, stance `pragmatist`,
horizon 365 days (730 for year-boundary claims), `realism_v1` for zone/grid frost or humidity seams.

## Enhancement pass

What was re-verified in current source (runtime not re-probed):

- PK1 confirmed: no pumpkin key in `WATER_STRESS_KY` (`yield.ts:195-217`), no Ky crop mapping
  (`yield.ts:222-246`), legacy fallback at `agronomy.ts:1939-1947`; catalog peak `pumpkin.json:70`.
- PK2 **invalidated**: `wetHoldingClockAtHarvest` needs a numeric safe-storage moisture
  (`drying.ts:1275-1283`) and the produce profile is null (`grain-handling.json:247-268`); produce
  holding is instead priced by `produceHoldingLoss` (`crop-quality.ts:753-801`).
- PK3 confirmed: cap at `crop-quality.ts:2128`, ceiling at `:2132-2137`, documented at `:2116-2121`.
- NEW-01: `withPlantingHistoryQuality` has no caller in `src/` (`field-history.ts:669-685`) and
  harvest history always carries a yield (`crop-completion-harvest.ts:150-170`), so the marker
  consumers (`carry-over.ts:47-61`, `observe-alerts.ts:1063-1066`) have no producer.
- NEW-02: contract fallback at harvest (`crop-completion-harvest.ts:734-747`) vs the strict sale
  gate (`timing-curves.ts:1069-1090`, `market-sale-paths.ts:566-593`).

What could not be re-verified: dispatcher behaviour, the holding-life consumer, specialty contract
outlets and the 365-day rollover - unchanged from the original pass.

Queries used: grep for `pumpkinFrostInjuryPct`, `pumpkinFrostGradeCeiling`, `WATER_STRESS_KY`,
`waterStressCropIdFor`, `clearWetClockIfDry`, `wetHoldingHours`, `wetHoldingClockAtHarvest`,
`withPlantingHistoryQuality`, `unharvested_pumpkin`, `CONTRACT_SALE_STRICT_CROPS`, `contractSaleMode`;
reads of `crop-quality.ts:720-819,1040-1099,2100-2159`, `yield.ts:180-299`,
`drying.ts:100-179,1240-1419`, `field-history.ts:1-120,640-799`, `crop-completion-harvest.ts:120-179,650-769`,
`market-sale-paths.ts:100-229,540-619`, `timing-curves.ts:1041-1111`, `grain-handling.json:185-314`,
`carry-over.ts`, `observe-alerts.ts:1055-1075`.

Evidence classes: source-verified for all re-checked claims; committed-artifact for catalog values;
no runtime-probed or historical claims added.
