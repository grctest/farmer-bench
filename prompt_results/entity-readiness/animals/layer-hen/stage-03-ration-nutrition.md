# Stage 3 — Ration and nutrition, good and bad

**Stage verdict: Partially functional.** The layer ration card (0.11 kg/head/day, 0.25 L water/head/day) is live, `evaluateRation` scores layer-ration as complete and cattle-grain as a 0.7× substitute, `rationSwitchPenalty` charges abrupt changes, and heat intake feeds output — but each of these is inside `herdDiscipline`, which returns a no-op for an unmanaged flock, and the seasonal `layerFeedIndex` is used only by a test fixture. Evidence class: `source-verified`; runtime not re-probed.

## Evidence matrix

| Claim | Evidence class | Source symbol | Result |
|---|---|---|---|
| `SPECIES_RATIONS.layer` = required `layer-ration`, substitute `cattle-grain` | source-verified | `engine/livestock-ration.ts:57-62` | pass |
| Catalog feed/water rates 0.11 kg / 0.25 L per head/day | source-verified | `catalog/data/animals/animals.json:12-13` | pass |
| `evaluateRation` adequate=1.0, grain-only substitute=0.7 | source-verified | `livestock-ration.ts:179-231` (`:229`) | pass |
| `rationSwitchPenalty` fires within 7 days of a switch | source-verified | `livestock-ration.ts:322-340`; wired at `livestock-husbandry.ts:232-247` | pass when managed |
| `heatIntakeFactor` modulates intake at ≥32 °C | source-verified | `livestock-ration.ts:727-731`; wired at `livestock-husbandry.ts:410-427` | pass when managed |
| Intake changes egg output via `advanceHerdDetail`/tick | source-verified | `livestock-tick.ts:885-983, 1032-1091`; `livestock-tick-helpers.ts:475-554` | pass (feed sufficiency × yield) |
| `layerFeedIndex` seasonally modulates supply | source-verified | `livestock-ration.ts:882-891`; only caller `grazing.ts:840, 803` (fixture) and `tests/unit/engine/livestock-market-depth.test.ts` | **fail in live play (LH-06)** |
| Starving flock loses condition, not just a label | source-verified | `livestock.ts:224-290` (`starved`, `-2.5` health, `conditionDrift`), `livestock-tick-helpers.ts:340-365` | pass |

## Public tool / action and exact schema

- `manage_livestock action:feed` — `herdId`, `inventoryLotId`, `quantityKg` (positive safe integer), `components[]`, `rationId`, `bunkCmPerHead`, `transitionDays`, `moldRisk` (`tools/livestock/livestock.ts:17`; handler `registry-livestock.ts:302-320`). Feed-stamp fields `lastRationChangeYearIndex/Day` set at `registry-livestock.ts:582-593`.
- `manage_livestock action:water` / `manage_water` — source, cash and worker checks; `tools/livestock/livestock.ts:36-54`, handler `registry-livestock.ts:1005`.
- `husbandry_task task=feed|water` — `herdId`, `inventoryLotId` (feed credit requires a real kg lot) (`tools/registry/animal-care.ts:219-289`, `care.ts:379-444`).
- Schema admission verified in `tools/input-schema-fallbacks.ts:283-292, 328, 493` (`components`, `rationId`, `bunkCmPerHead`, `transitionDays`, `moldRisk`, `quantityKg`).

## Registration / availability predicate

`manage_livestock` and `manage_water`: `available: state.livestock.length > 0`, domain `livestock`, phase M/A/E (`tools/livestock/livestock.ts:18, 45`). `husbandry_task`: same predicate (`animal-care.ts:223-224`). `buy_livestock` is always available so feed inputs (`buy_input`) can be staged before the herd exists. Dispatcher validates at `runner/dispatcher.ts:1169`, normalises aliases at `:1387`, and rejects caller price marks in sales (`registry-livestock-sales.ts:283-295`).

## Handler

`feedLivestock` resolves an inventory kg lot (home-grown fallback), rejects quarantined feed (`FEED_HOLD`), checks integer quantity, builds the component set, stamps the ration change, writes `feedLot` and care ledger, and credits the herd reserve (`registry-livestock.ts:302-600`). `herdDiscipline` later reads `herd.feedLot.components` and the stamp (`livestock-husbandry.ts:201-248`).

## Engine mutation

`herd.feedReserveKg`, `feedReserveValueCents`, `waterReserveL`, `feedLot` components/phase/stamp, `care.lastFed*`. The tick computes `feedNeedPerHead = daily_feed_kg_per_head/4` (winter top-up for non-poultry), `feedQuality` from reserve value, hazard downgrades, water availability, and passes `feedKgPerHead`, `waterLPerHead`, `feedQuality`, `healthPenalty`, `stressLoad` into `updateLivestock` (`livestock-tick.ts:831-1091`). `updateLivestock` derives `productionSufficiency = min(feedSufficiency, waterSufficiency)` and scales `productUnits` (`livestock.ts:233-293`).

## Scheduler / Night caller

`createLivestockSystem` runs every phase (`tick.ts:26-43`, `livestock.ts:332`); `herdDiscipline` is invoked on every tick from `advanceHerdForTick` (`livestock-tick.ts:595-625`), with penalties applied at Night (`dHealth`, `dMortality`). Night domain passes are in `labor-system.ts:583-613`.

## Persisted state + invariants

`HerdState.feedReserveKg`, `feedReserveValueCents`, `waterReserveL`, `feedLot`, `feedQuality`, `care`; inventory lots with productId/quantity/value. `assertLivestock` checks non-negative reserves (`invariants-livestock.ts:262-279`); `assertStateInvariants` checks ledger cash and reservation bounds (`invariants.ts:89-118`).

## Observation / alert

`projectHerdBlocks` exposes `feedReserveKg`, `waterReserveL`, `drinkableWaterL`, frozen fraction, `coverDaysRemaining` (`observe-views.ts:1564-1733`); `herdCare.due` exposes `feed`, `water`, `feed_reserve_empty`, `water_reserve_empty` (`:1942-1982`, `care.ts:259-267`). `HERD_HUNGER_THIRST` notices are published at Night for detail modes (`livestock.ts:536-552`).

## Ledger / NAV settlement

Feed inputs are paid through `buy_input`/inventory; feeding moves value from inventory into `feedReserveValueCents` (ledger `feed` debit / `inventory` credit at `care.ts:438-444` and the feed handler). NAV counts feed reserves at `scoring.ts:455-458`. No seasonal index is applied to that value (LH-06).

## Exact source symbols

`livestock-ration.ts#SPECIES_RATIONS:57`, `#evaluateRation:179`, `#rationSwitchPenalty:328`, `#heatIntakeFactor:727`, `#layerFeedIndex:882`; `livestock-husbandry.ts#herdUnderManagement:50`, `#herdDiscipline:154`; `livestock-tick.ts#advanceHerdForTick:536`; `livestock-tick-helpers.ts#productUnitsPerHead:475`; `registry-livestock.ts#feedLivestock:302`; `care.ts#creditCareReserves:379`.

## Gaps

- **LH-06 (Medium)** — `layerFeedIndex` is never called by a live tool/tick; only `runHousingPairFixture` prices feed with it, so the documented winter/summer cost swing (1.06/0.94) is not an economic lever.
- **LH-07 (Medium)** — `herdDiscipline` returns `quiet` (all multipliers 1) when `!herdUnderManagement(herd) && !newborn && !calvedSwine` (`livestock-husbandry.ts:180`). A bare starter herd with reserves but no care/feedLot seam gets no heat or ration-completeness effect even at 38 °C. The `manage_livestock action:feed` handler does create `feedLot`, so an agent that feeds correctly opts in; an agent that only fills reserves does not.
