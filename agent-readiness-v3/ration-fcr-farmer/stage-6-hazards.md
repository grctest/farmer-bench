# Stage 6 — Hazards

## Intended behavior

Hazards are the downside of the ration edge: contaminated feed cuts health, copper dosed from the wrong bag poisons sheep, mineral deficiencies are corrected by balancing doses, and feed-hazard triggers should warn before the cut lands. `lat.md/livestock-systems#Disease and health` cites `feedHazardHealthFactor`; `lat.md/nutrient-herd-detail#Body condition and hazards` cites `feedHazardTrigger`; `lat.md/livestock-systems#Nutrition and growth` cites `mineralBalancingDose` and `assessCopperPoisoning`.

## What works now

- Feed-time hazards are real: `assessFeedHazard` (`src/farmbench/engine/livestock-ration.ts:257-315`) returns `MYCOTOXIN_RISK`, `ACIDOSIS_RISK`, `COPPER_TOXICITY` or `SPECIES_CROSS_USE` with a `healthPenalty` and `valueFactor`. Probe: feeding `moldRisk: 'moldy'` dropped a swine herd's health from 83 to 75.5, returned `hazard: MYCOTOXIN_RISK`, and a switch to a bare ration stamped the acidosis clock. The health hit and value discount are applied in `feedLivestock` (`src/farmbench/tools/livestock/registry-livestock.ts:372-380,424-451`).
- Copper toxicity is a committed, priced outcome, not a refusal: `assessCopperPoisoning` with `COPPER_TOXICITY_WITHDRAWAL_DAYS = 28` (`src/farmbench/engine/livestock-nutrition.ts:68,420-483`) is called from `manage_livestock action=minerals` (`src/farmbench/tools/livestock/registry-livestock-followups.ts:470-616`, dispatch `:1038-1041`). Probe: feeding `mineral-mix` to sheep returned `hazard: COPPER_TOXICITY, outputMultiplier: 0.45`; dosing through `action=minerals` books the dose, clears the deficiency, posts a vet cost and stamps a withdrawal.
- Mineral balancing is wired into the night tick: `applyMineralTick` → `mineralBalancingDose` (`src/farmbench/engine/livestock-nutrition.ts:100-132,225-242`) consumes one daily need per night to clear the oldest real deficiency flag when cover is at least two days (`src/farmbench/engine/livestock-tick.ts:192`). `get_herd_status` publishes `minerals.inventoryKg`, `dailyNeedKg` and `deficiencyFlags`.
- `feedHazardHealthFactor` (`src/farmbench/engine/livestock-health.ts:138-152`) and `feedHazardTrigger` / `feedHazardLotNotice` (`src/farmbench/engine/livestock-depth.ts:82-130`) exist and the tick posts a named `FEED_HAZARD_LOT` notice when a hazardous active lot is detected (`src/farmbench/engine/livestock-tick.ts:656-688`).

## What is broken or missing now

- **RF-4 (Medium, NEW): the nightly feed-hazard trigger is dead for every catalog feed.** `feedHazard` (`src/farmbench/engine/livestock-depth.ts:193-240`) only recognizes four legacy ingredient strings — `nitrate-rich forage`, `moldy grain`, `whole cottonseed`, `urea`. The tick calls it with `hazardLot.productId` (`src/farmbench/engine/livestock-tick.ts:660-674`), which is always a catalog SKU (`cattle-grain`, `soy-meal`, `fodder-roots`, `mineral-mix`, `hay`, `silage`, `tmr-ration`). Every such call returns `{ hazardous: false, note: 'Unknown ingredient' }`, so the nightly ration-quality downgrade and the `FEED_HAZARD_LOT` notice can never fire from the live path. The only hazard a ration farmer can actually hit is the hidden feed-time `moldRisk` argument (RF-3) or cross-species feeding.
- `assessFeedHazard`'s `moldRisk` and `abruptSwitch` paths are only reachable through undiscoverable tool arguments (`src/farmbench/tools/input-schema-fallbacks.ts:16`), so a schema-trusting agent sees none of the mycotoxin/acidosis mechanics.
- `assessCopperPoisoning` is reachable through the `action=minerals` alias family (`src/farmbench/tools/livestock/registry-livestock-followups.ts:1038-1041`), but `clearDeficiencies` and the mineral lot id are likewise not in the published schema; the `COPPER_TOXICITY_WITHDRAWAL_DAYS` gate is real but hard to exercise deliberately.
- Hazard/bunk codes are returned on the feed result and posted as notices, but `HerdObservation` carries no active-hazard field (`src/farmbench/engine/observe.ts:684-724`), so a hazard that lands between the agent's daily reads is only visible in the raw `notices` array.

## Exact fixes

1. Make `feedHazard` understand catalog feeds: map shipped SKUs and their `storageQuality`/`storageLossPct` spoilage state into the four hazard classes (e.g. a moldy `cattle-grain` lot from `forage` storage), so the tick's `feedHazardHealthFactor` downgrade and `feedHazardLotNotice` fire on real lots (`src/farmbench/engine/livestock-depth.ts:193-240`, `src/farmbench/engine/livestock-tick.ts:660-688`).
2. Add `moldRisk`, `abruptSwitch`, `clearDeficiencies` and the mineral lot arguments to the published `manage_livestock` schema (RF-3) and expose `activeFeedHazard`/`copperWithdrawalDaysRemaining` on `HerdObservation` (`src/farmbench/engine/observe.ts:684-724`).
3. Give `feedHazardTrigger` a catalog-backed ingredient table so the pre-feed warning the docs promise exists for SKUs the agent can actually buy.
