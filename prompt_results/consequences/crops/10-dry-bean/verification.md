# Verification - dry bean

Audit identity: seed 1, standard ruleset, 365-day horizon (730 for
rotation/year-boundary), full observability, herd livestock detail, baseline
perturbation, standard difficulty, pragmatist stance. Seeds 2 and 3 are the
repeat identity; nothing was run.

## Explicit non-re-probed statements

- **Runtime behavior is not re-probed.** No simulator, dispatcher, work order,
  tick or CLI command was executed.
- No `bun test`, vitest, lint, typecheck, `lat check` or full check chain was run.
- No live model provider was contacted.
- No source, test, catalog, configuration or `lat.md/` file was modified.
- All claims are source-derived or committed-artifact.

## Source-derived checks

| Check | Method | Result |
|---|---|---|
| Catalog identity | `dry_bean.json` | GDD 10/30/1100; plant May 15-Jun 20 (opt May 25-Jun 5); harvest Sep 20-Oct 20; 2,000 lb/ac; 35c/lb; 105,000 seeds/ac; 0.875 stand; `storage_sensitive`; N reference 40 |
| Harvest lot unit | `yield_ceiling.unit` `lb/ac`, `base_price.unit` `lb` -> `harvestToInventory` `unit: 'lb'` | lb |
| Bin storage | `storage.ts#storeGrain`: `lot.unit !== 'bu' && oilseedLbPerBu === undefined`; `isOilseedWeightLot` requires handling class `oilseed` | refused for dry bean (grain) |
| Dryer | `storage.ts#dryBatch`: `lot.unit !== 'bu'` | refused |
| Haul | `logistics.ts` haul: `lot.unit !== 'bu'` | refused |
| Elevator drying/shrink | `elevatorLot` requires bu or pound oilseed | not applied to dry bean |
| Night shrink/heating | `market-system.ts`: skips lots not bu and not oilseed-weight | skipped |
| 35 C ceiling | `drying.ts#maxDryingAirTempCForCrop('dry_bean')` 35; `cropHeatDamageShare(..., 'dry_bean')` | correct but unreachable |
| Pod shatter | `crop-quality.ts#dryBeanPodShatterLb` `min(400, past*12)`; `acres` unused | flat per field |
| Zoned shatter | `crop-zone-commit.ts` calls bird/canola shatter but not dry bean | absent |
| Zone lot id | `crop-zones.ts` `L-<field>-<zone>-<crop>-Y<year>` | year-unique (prior NEW-03 resolved) |
| Moisture dock | `dryBeanDockCentsPerLb` | per pound, live |
| Severe moisture | `DRY_BEAN_SEVERE_MOISTURE_PCT` 22 in `settledLotPriceCents` | sample grade above 22% |
| Splits/FM refusal | 10% / 6% | live |
| Sclerotinia sharing | host group + profile | live |
| Pollination | `CROP_POLLINATION.dry_bean` [0.5, 0.6] vs catalog null | mismatch |
| Unharvested marker | `withPlantingHistoryQuality` no caller | unreachable |
| Stand fraction | canola-only at planting | 0.875 unused |

## Arithmetic

- 2,000 lb/ac x 35c/lb = 70,000c/ac gross at the ceiling.
- 2,000 lb / 60 lb/bu = 33.3 bu-equivalent (the capacity a bin should see).
- Shatter: 400 lb cap = 10 lb/ac on 40 ac; per-acre cap would be 400 lb/ac = 20% of yield.
- Moisture dock at 25%: 6c/lb, i.e. 17% of a 35c/lb quote.

## Replay / year-boundary (source-derived, not executed)

1. Harvest lot ids are deterministic; sales consume the lot.
2. `clock.ts#advancePhase` rolls the year without clearing stand, history, seedbank, lots or ledger.
3. Four-season history keeps rotation pressure across the boundary.
4. No yield-less planting row exists, so the documented unharvested marker cannot survive or fire.

## Seeds 2 and 3

Not run. Weather-dependent claims (frost, Sclerotinia wetness, shatter days) are
bands, not outcomes, and need an authorized fixed-seed probe to become runtime evidence.
