# Stage 1 — Orientation

## Intended behavior

The feed-hazard auditor must see danger **before** feeding. `lat.md/nutrient-herd-detail#Body condition and hazards` promises body condition and feed-hazard triggers that flag dangerous feed; `lat.md/livestock-systems#Nutrition and growth` cites `reserveQualityReport` as the agent-facing reserve-quality summary; `lat.md/crops#Forage enterprise` and `lat.md/tool-catalog#Markets and logistics` imply stored-feed quality and storage/logistics tools. `lat.md/tools#Observations` says `buildObservation` projects herds and alerts so the agent can ground decisions without hidden-state lookups.

## What works now

- `get_inventory` is exposed and returns stored lots (`L-002 layer-ration 2000 kg` etc.) in the seed-1 probe.
- `manage_livestock action=reserves` is reachable and calls `reserveQualityReport` (`src/farmbench/tools/livestock/registry-livestock-depth.ts:147-171`). Probe (swine herd H-002, day 1): `feedQuality:1, waterQuality:0.613, frozenWaterFraction:0.43, usableFeedKg:0, feedDaysRemaining:0, alerts:["water frozen","feed under one day","water under one day"]`. Quality/freeze/shortage alerts are real and computed by `src/farmbench/engine/livestock-reserves.ts:255-308`.
- `get_herd_status` publishes `feedQuality.qualityScore`, `waterQuality`, `minerals.deficiencyFlags`, `care`, `feedReserveKg` (`src/farmbench/tools/registry/foundation.ts:164-171`).
- `track_condition` can seed the 14-entry BCS history the night tick appends to (`src/farmbench/tools/registry/animal-care.ts:527-576`).

## What is broken or missing now

- **FH-1 (High): no hazard field on any pre-feed read.** Probe `get_inventory` lot keys were `id, productId, quantity, unit, valueCents` — no `moisturePct`, `storageQuality`, `storageLossPct`, `wetHoldingHours`, `mycotoxinRisk` or `grade`. `buildObservation` top keys included `herds, notices, alerts, fields, …` but each `obs.herds[i]` had only `id, speciesId, head, feedReserveKg, healthPct, waterReserveL, productUnits` (`src/farmbench/engine/observe.ts:502,691-695`), and `obs.alerts` was empty. There is no enabling tool that surfaces a stored-lot hazard before the agent commits a ration.
- **`reserveQualityReport` is a price proxy, not a hazard test (FH-10):** `feedQuality` comes from `feedQualityFromValue(feedReserveValueCents / feedReserveKg)` with `NOMINAL_FEED_VALUE_CENTS_PER_KG = 30` (`src/farmbench/engine/livestock-reserves.ts:52,55-69,273-277`). A cheap moldy lot is flagged only as "low feed quality" when value/kg falls; a genuinely toxic but normally priced lot reports quality 1. No moisture or mycotoxin input exists.
- Hazard flags that do exist are **post-decision**: `feedHazardCode`/`hazard` appear in the `manage_livestock action=feed` result (`src/farmbench/tools/livestock/registry-livestock.ts:495-521`), after the feed has already mutated state; the `FEED_HAZARD_LOT` notice is dead (stage 2).
- `manage_storage` has no `status`/inspection action (probe: `allowed: estimate, prep_bin, enter_bin, dry, dry_batch, move`), so the agent cannot query storage hazard state either (FH-9).

## Exact fixes

1. Add `moisturePct`, `storageQuality`, `wetHoldingHours`, `mycotoxinRisk` and a boolean `feedHazardSuspect` to the `get_inventory` projection and to `HerdObservation` in `buildObservation` (`src/farmbench/engine/observe.ts:691-695`); derive them from the same helpers the sale path uses.
2. Extend `reserveQualityReport` (`src/farmbench/engine/livestock-reserves.ts:255`) with optional `mycotoxinPct`/`storageQuality` inputs and let `feedQualityFromValue` be overridden by a real test; publish a `hazardSuspect` alert distinct from the price proxy.
3. Add a `manage_storage action=inspect` that returns `mycotoxinRiskIndex`, `siloHeatingRiskLots` and failed-bin spoilage for each stored lot, so screening is possible before feeding or selling.
