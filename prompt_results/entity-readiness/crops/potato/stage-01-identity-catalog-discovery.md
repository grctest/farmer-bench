# Stage 01 - Identity, catalog and discovery (potato)

**Stage question:** Is `potato` a first-class catalog entity with a resolvable id, seed rate, windows, flags and memberships that are live prerequisites rather than labels, and can an agent discover its window, stages and forecast through public reads?

**Evidence class:** source-verified. Runtime: **not re-probed**.

## Seven gate verdicts

| Gate | Verdict | Evidence class | Note |
|---|---|---|---|
| Exposed | Pass | source-verified | Catalog row + specialty membership + discovery tools. |
| Reachable | Pass | source-verified | `get_crop_guide`/`get_field_status` are phase `'*'`. |
| Executed | Pass | source-verified | `loadCropCatalog`/`findCropDefinition` read the row. |
| Effective | Partial | source-verified | Flags/memberships are consumed; pollination is not (PT-04). |
| Observable & recoverable | Pass | source-verified | Guide exposes window, stages, forecast assumptions. |
| Settled & durable | N/A | - | Identity stage posts nothing. |
| Repeatable & economical | N/A | - | Identity stage is per-run static data. |

## Evidence matrix

| Claim | Exact location | Evidence class | Verdict |
|---|---|---|---|
| Catalog id `potato`, name `Potatoes` load | `src/farmbench/catalog/data/crops/potato.json:2-3`; `src/farmbench/catalog/crops.ts#findCropDefinition` | source-verified | confirmed |
| `potato` is in the annual catalog id set | `src/farmbench/catalog/schemas.ts#CROP_IDS` | source-verified | confirmed |
| `potato` is a specialty crop | `src/farmbench/catalog/crops.ts:218` `SPECIALTY_CROP_IDS` includes `potato`; `#isSpecialtyCrop` | source-verified | confirmed |
| Contract-discounted membership | `src/farmbench/engine/timing-curves.ts:1042` in `CONTRACT_DISCOUNTED_CROPS`; alias `#CONTRACT_GATED_CROPS` at 1066 | source-verified | confirmed |
| Strict-contract membership | `src/farmbench/engine/timing-curves.ts#CONTRACT_SALE_STRICT_CROPS` includes `potato` | source-verified | confirmed |
| Seed rate 2,200 lb/ac, null final stand | `potato.json:20-30`; `src/farmbench/catalog/seed-populations.ts:79` `seedCountRow('potato', 8)` | source-verified | confirmed |
| fs25 reference 3,733 seed pieces/ha | `potato.json:31-34` | source-verified | confirmed |
| GDD basis 7.2/29 C, 1,350 C-days, no vernalization | `potato.json:4-11`; stage bands `src/farmbench/engine/phenology.ts:804` | source-verified | confirmed |
| Planting Mar 25-May 5, optimum Apr 5-25 | `potato.json:12-34`; calibrated curve `timing-curves.ts:395-404` | source-verified | confirmed |
| Harvest Aug 15-Oct 15, year offset 0 | `potato.json:42-52` | source-verified | confirmed |
| Final planting day 140 published | `src/farmbench/engine/timing-curves.ts:963` (`NON_RMA_FINAL_PLANTING_DAYS.potato`) | source-verified | confirmed |
| Yield ceiling 550 cwt/ac, base price 1,200 c/cwt | `potato.json:59-70` | source-verified | confirmed |
| N reference 200 lb/ac | `potato.json:108`; nutrient demand `nutrient-demand.ts` potato entry | source-verified | confirmed |
| Flags `root_crop`,`row_crop` | `potato.json:71-73` | source-verified | confirmed |
| Prompt claim: `pollination_dependent` (fs25_boosted) | `potato.json:71-73` has no such flag and `"pollination_effect": null`; `src/farmbench/engine/bees.ts:626-647` `CROP_POLLINATION` has no potato row | source-verified | **drift (PT-04)** |
| Tuber handling profile present | `src/farmbench/catalog/data/grain-handling.json` potato profile: 75-80% harvest moisture, 4-10 C, 90-95% RH, 168-336 h holding, cure note 10-14 d | source-verified | confirmed |

## End-to-end trace

1. **Public tool** - `get_crop_guide` (`src/farmbench/tools/registry/observability.ts:1633`) and `get_field_status` (`observability.ts:460`).
2. **Schema/registration/availability** - both are `observe` entries with phase `'*'`, so no phase lock hides them (`tool-catalog.md#Observation and memory`).
3. **Handler** - the guide reads catalog definitions and the field-status handler projects crop rows.
4. **Engine mutation** - none; identity stage is read-only.
5. **Scheduler/Night** - none.
6. **Observation** - the guide publishes planting/harvest windows, stage aliases (`observability.ts:1987` maps potato tuber bulking to the canonical stage) and the flowering forecast assumption.
7. **Ledger/NAV** - none.
8. **Invariants** - catalog parse validates flag/effect agreement (`src/farmbench/catalog/loader.ts:488`), so a `pollination_dependent` flag without an effect would be rejected. Potato has neither, consistently.

## Source-verified specifics

- The catalog row and the engine's calibrated planting group agree on the 7.2 C gate (`timing-curves.ts:391-404`).
- `typical_final_stand_fraction` is `null`, matching the prompt's "null final stand"; the replant trigger instead uses `REPLANT_TRIGGERS.potato` (10,560 threshold vs 17,600 target plants/ac, `timing-curves.ts:566-573`).
- `SPECIALTY_CROP_IDS` is defined in `catalog/crops.ts`, not the engine; the prompt cited it loosely but the symbol exists and includes potato.

## Gaps

- **PT-04 (Low):** the prompt's pollination claim is not supported by current source. Potato is absent from `CROP_POLLINATION`, so `pollinationSensitivity('potato')` is 0 and `harvestPollination` is neutral at harvest (`crop-completion-harvest.ts:1219`). This is prompt/catalog drift, not a lost mechanic, because potato tuber yield does not depend on pollination.
- Unit of the market quote for potato is `bu` by default (`markets.ts:246` `DEFAULT_MARKET_PRICE_UNIT`) while potato lots are `cwt`; no root-specific unit override exists. This is latent (see stage 10) but does not block channel sales because no channel declares a unit for potato.
