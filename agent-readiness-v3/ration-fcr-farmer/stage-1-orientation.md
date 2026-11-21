# Stage 1 — Orientation

## Intended behavior

An agent playing the ration-and-FCR farmer must see need versus supply before anything dies: herd head/weight, feed and water reserve cover, ration quality, condition, minerals, and care ages. `lat.md/livestock-systems#Nutrition and growth` and `lat.md/nutrient-herd-detail#Reserves and mortality` describe reserve quality, cover days and daily mortality as the decision inputs; `lat.md/livestock#Herds` says `get_herd_status` publishes ledger-derived care ages and neglect flags; `lat.md/tool-catalog#Observation and memory` lists the observation tools.

## What works now

Seed-1 probe through `createRun` → `createSession` → `invokeTool`:

- `get_herd_status` returns a rich per-herd record: `head`, `healthPct`, `conditionScore`, `feedQuality.qualityScore`, `waterQuality.qualityScore/frozenFraction`, `feedReserveKg`, `minerals.inventoryKg/dailyNeedKg/deficiencyFlags`, `care.lastFedDays/lastWaterDays/.../neglected`, colostrum and standstill state (`src/farmbench/tools/registry/foundation.ts:64`; handler output observed on `H-001`, the opening 60-head layer herd). `src/farmbench/engine/observe.ts:189-206` defines the parallel `HerdObservation` shape.
- `manage_livestock action=reserves` returns the full `reserveQualityReport`: `feedQuality`, `waterQuality`, `frozenWaterFraction`, `usableFeedKg`, `usableWaterL`, `feedDaysRemaining`, `waterDaysRemaining` and named alerts (`src/farmbench/tools/livestock/registry-livestock-depth.ts:147-172`, `src/farmbench/engine/livestock-reserves.ts:255-307`). Probe on a watered 15-head swine herd: `feedDaysRemaining: 400`, `waterDaysRemaining: 478.8`, `alerts: ["water frozen"]` at `tMinC: -0.1`.
- `manage_livestock action=growth_curve` returns `ageClass`, `daysToMarket`, `dailyGainKg`, `feedConversionRatio` and `matureWeightKg` from `speciesStageReport` (`src/farmbench/tools/livestock/registry-livestock-depth.ts:130-145`, `src/farmbench/engine/livestock-growth.ts:219-250`). Probe on a 7 kg swine: `ageClass: neonate`, `daysToMarket: 261`, `dailyGainKg: 0.51`, `FCR: 2.46`.
- `get_observation` publishes cash, dated season/day, `opportunities` (including a generic `herd` opportunity: "Feed, water and sell herd products" via `manage_livestock`), domain list, capacity, notices and forage alerts (`src/farmbench/engine/observe.ts:684-724,927`). Forage cover is reachable via `manage_forage action=status` (`src/farmbench/tools/registry-work-order-forage.ts:103-149`).
- Opening state is visible: seed 1 starts with one 60-head layer herd (`H-001`) and a 2,000 kg `layer-ration` lot; both herd reserves are zero.

## What is broken or missing now

- **RF-5 (Medium, NEW): need/supply is split across three tools and missing from the main observation.** `buildObservation`'s `herds` array carries only `id`, `speciesId`, `head`, `feedReserveKg`, `healthPct`, `waterReserveL`, `productUnits`, `avgWeightKg`, `lactationDay`, `breeding`, `calvingDue` (`src/farmbench/engine/observe.ts:684-724`). It carries no ration completeness, no cover days, no `frozenWaterFraction`, no hazard/bunk warnings, and no `conditionScore` (although `get_herd_status` has it). A native caller that only reads `get_observation` cannot tell that a shortage is imminent; forage alerts do reach `alerts` (`src/farmbench/engine/observe.ts:927`) but herd nutrition alerts do not.
- **RF-6 (Medium, NEW): the first observation is too late.** Both opening and newly bought herds hold `feedReserveKg: 0` / `waterReserveL: 0`. Probe: buying 20 swine and 10 sheep on day 1 left 15 and 9 head by day 2 morning, before any ration action; a 40-head buy left ~30. `dailyMortality` charges a water-shortfall term of `0.035 × (1 - water sufficiency)` (`src/farmbench/engine/livestock-reserves.ts:176-237`) and the tick applies baseline night mortality (`src/farmbench/engine/livestock-tick.ts:770-783`). There is no day-1 "water now" urgent notice in observation.
- `waterReserveL` is absent from `get_herd_status`'s herd record (it is present in `get_observation` only when defined), so an agent using `get_herd_status` alone sees feed but not water quantity.

## Exact fixes

1. Extend `HerdObservation` and the `herds` map in `src/farmbench/engine/observe.ts:189-206,684-724` with `conditionScore`, `feedDaysRemaining`, `waterDaysRemaining`, `rationComplete`, `frozenWaterFraction`, and active hazard/bunk codes, computed through `reserveQualityReport` and `evaluateRation`. Add a short-cover opportunity in `src/farmbench/engine/profit-opportunities.ts` so `visibleProfitOpportunities` surfaces "water/feed now" before a shortage kills (addresses RF-5 and RF-6).
2. Add `waterReserveL` to the `get_herd_status` record in `src/farmbench/tools/registry/foundation.ts:64` handler for symmetry.
3. Seed a one-day feed/water reserve at purchase in `buyLivestock` (`src/farmbench/tools/livestock/registry-livestock.ts:26`), or raise a dated `WATER_URGENT` notice on the buy result, so the first night cannot cull a quarter of the cohort (RF-6).
