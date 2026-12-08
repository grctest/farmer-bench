# Verification — dry bean

## Verified (source-verified)

- Catalog values (`dry_bean.json`): 2,000 lb/ac, 35¢/lb, water peak `pod set`, `storage_sensitive`.
- Ky `{ overall: 0.9, 'pod set': 1.15 }` and stage map (`yield.ts:210`, `:281`).
- Pod-shatter deadline/max and the acres defect (`crop-quality.ts:2093`–`2114`).
- Sclerotinia timing grade (`crop-quality.ts:2050`) consumed at `crop-completion-harvest.ts:1064`.
- Grain handling profile (`grain-handling.json:160`) and severe moisture default
  (`market-sale-paths.ts:502`).
- Settlement gate (`market-sale-paths.ts:474`) and ticket arithmetic (`elevator.ts:916`).

## Not verified

- Runtime behaviour is **not re-probed**.
- `DRY_BEAN_MAX_DRYING_AIR_TEMP_C` / `maxDryingAirTempCForCrop` values, buyer outlets, harvest
  horizon and 365/730-day rollover.

## Queries used

`rg` over `src/farmbench` for: `dryBeanPodShatter`, `DRY_BEAN_SHATTER`, `sclerotiniaTimingGrade`,
`sclerotiniaDiseasePressure`, `clearWetClockIfDry`, `settledLotPriceCents`, `WATER_STRESS_KY`.

## Evidence-class summary

source-verified (code + catalog); committed-artifact (catalog thresholds); runtime-probed: none;
historical: none relied upon.

## Fixed identity

seed 1, ruleset `standard`, opening scenario "standard diversified farm", observability `full`,
livestock detail `herd`, perturbation `baseline`, difficulty `standard`, stance `pragmatist`,
horizon 365 days (730 for rotation/pathogen and year-boundary claims), `realism_v1` for zone/weather
seams.

## Enhancement pass

Re-verified against current source (seed 42, standard ruleset, 365-day horizon; runtime not
re-probed):

- `crop-quality.ts:2093-2114` - shatter curve still ignores acres; live sites
  `crop-completion-harvest.ts:1128` and `observe-alerts.ts:1347`.
- `elevator.ts:916-1015`, `:1034-1072` - ticket takes `quantityBu`/`priceCentsPerBu`; unit-aware
  fail-closed only for bushel lots.
- `registry-work-order-harvest.ts:263-265`, `:326-370`, `:629-635`; `zone-fanout.ts:276-351`;
  `crop-zone-commit.ts:433-579`; `crop-zones.ts:991-1159` - zoned harvest bypasses window,
  shatter, Sclerotinia, moisture/delay and nutrient settlement (NEW-01).
- `field-history.ts:669-685`, `:694-698`, `:711-722`, `:750-782`; `crop-completion-harvest.ts:150-170`;
  `crop-completion.ts:821-833`; `observe-alerts.ts:1062-1077` - dry-bean unharvested marker has no
  writer (NEW-02).
- `crop-zones.ts:1131`; `invariants.ts:1270-1273` - zone lot ids are not year-unique and inventory
  ids must be unique (NEW-03).
- `yield.ts:210`; `market-sale-paths.ts:502`, `:658-673`; `grain-handling.json:160-180` - catalog
  and dock anchors still current.

Could not re-verify: dispatcher success, buyer outlets end to end, 365/730-day rollover.

Queries used: `grep`/`read` for `dryBeanPodShatter`, `DRY_BEAN_SHATTER`, `sclerotiniaTimingGrade`,
`sclerotiniaDiseasePressure`, `clearWetClockIfDry`, `settledLotPriceCents`, `WATER_STRESS_KY`,
`DRY_BEAN_SEVERE_MOISTURE_PCT`, `DRY_BEAN_MAX_DRYING_AIR_TEMP_C`, `withFieldHistory`,
`withPlantingHistoryQuality`, `UNHARVESTED_HISTORY_MARKERS`, `createZonedHarvestWorkOrder`,
`planHarvestFanout`, `harvestZone`, `L-${input.fieldId}`.

Evidence-class summary: all enhancement claims source-verified; committed-artifact: catalog values
(`dry_bean.json`, `grain-handling.json`); runtime-probed: none; historical: none relied on.

Note: the prompt's implementation-map files `lat.md/agent-readiness.md`,
`lat.md/remediation-state.md`, `lat.md/code-quality-improvements.md` and `lat.md/navigation.md` do
not exist in the current tree (stale references); `lat.md/crops.md` and `lat.md/crop-operations.md`
were used instead.
