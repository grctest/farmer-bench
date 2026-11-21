# Findings and fixes — ration / FCR farmer (v3)

Severity-ranked findings re-derived from current source and seed-1 probes. There is no v1 or v2 `ration-fcr-farmer` folder, so there are no scenario-local historical findings to re-status; where an item overlaps a sibling audit it is named and independently verified here. `Status` uses: **NEW** (not in any prior Family audit), **STILL OPEN** (shared cross-persona residual reproduced here), **PARTIAL** (a mechanism is wired but only through a narrow path).

## RF-1 — No profitable feed-efficiency year (High, STILL OPEN)

- Evidence: seed-1 managed 365-day probe ended **20,398,845¢ NAV vs 26,586,000¢ opening = −6,187,155¢**; 40 weaners bought at 30,000¢/head, daily water + declared-complete ration, 30 head held at the 140 kg cap, no sale. `lat.md/validity-evidence#Baselines`; no profitability floor in `scripts/check-reference-year.ts`.
- Cause: weaner price exceeds per-head payout; fixed draw/rent/feed cost exceed revenue. Same residual as v3 `swine-pork-farmer` SP-5 and `lat.md/agent-readiness#Final remediation pass`.
- Fix: recalibrate `src/farmbench/catalog/data/animals/animals.json` weaner price, `src/farmbench/engine/calibrated-livestock.ts:41-79` FCR/market weight and `src/farmbench/tools/registry/markets.ts` per-head payout; add a feed-efficiency reference path and a floor in `scripts/check-reference-year.ts`. External-data decision — do not pick arbitrary constants.

## RF-2 — Ration completeness is self-reported; multi-component mix is not physical (High, NEW)

- Evidence: `feedLivestock` builds `components` from the caller's argument (`src/farmbench/tools/livestock/registry-livestock.ts:317-324`), scores it (`evaluateRation`, `:350`), but debits only `inventory[lotIndex]` by `quantityKg` (`:433-437`). Probe: declaring all four swine components and feeding 600 kg cattle-grain left soy-meal/fodder-roots/mineral-mix untouched while returning `rationComplete: true, outputMultiplier: 1`.
- Impact: the strategy's core mechanic can be claimed without buying or consuming the mix; conversely an honest agent must issue four undiscoverable feed calls per herd per day. Overlaps sibling SP-17 but is more severe here because ration design is the entire edge.
- Fix: in `feedLivestock`, debit a proportional `quantityKg` from every lot named in `components` (with a per-lot availability check), and return `consumedComponents`. Alternatively add a `mix_ration` tool analogous to `mix_tmr` (`src/farmbench/tools/registry/inputs.ts:365-503`) and require `feedLot` to reference the composed lot.

## RF-3 — Ration/heat/bunk/water/TMR arguments absent from published tool schemas (High, NEW)

- Evidence: zero occurrences of `components`, `rationId`, `phase`, `bunkCmPerHead`, `troughSpaces`, `flowLpm`, `moldRisk`, `transitionDays`, `grainLotId`, `grainKg`, `proteinLotId`, `mineralLotId`, `heatedWater` in `src/farmbench/tools/input-schema-fallbacks.ts:11-16`. Generated tools publish closed schemas (`additionalProperties: false`, `src/farmbench/tools/registry.ts:234-244`); dispatch uses permissive `validationSchemaFor` (`:214-230,384-390`). Probe: `bogusKey_xyz` accepted; `components`/`grainLotId` worked only because guessed.
- Impact: a native tool caller trusting the schema cannot express a complete ration, a TMR, bunk space, transition days, mold risk, or water sizing — i.e. cannot execute the tech tree at all. `lat.md/tool-domains#Schema fallbacks` promises the opposite.
- Fix: extend `ALL_TOOL_ARG_KEYS` / `TOOL_ARG_KEYS_BY_NAME` in `src/farmbench/tools/input-schema-fallbacks.ts`, or give `manage_livestock`, `manage_water` and `mix_tmr` hand-written input schemas; align the dispatch schema with the published one.

## RF-4 — Nightly feed-hazard trigger is dead for every catalog feed (Medium, NEW)

- Evidence: `feedHazard` recognizes only four legacy strings (`src/farmbench/engine/livestock-depth.ts:193-240`), while the tick passes `hazardLot.productId`, always a catalog SKU (`src/farmbench/engine/livestock-tick.ts:660-674`). Every call returns `{ hazardous: false, note: 'Unknown ingredient' }`, so `feedHazardHealthFactor` and `feedHazardLotNotice` never fire from the live path. Only hidden `moldRisk` feed args (RF-3) cut health (probe: 83 → 75.5).
- Impact: the "contaminated-ration health cuts / feed-hazard triggers" stage is invisible except through an undiscoverable argument.
- Fix: map shipped SKUs and their `storageQuality` spoilage state into `feedHazard`'s hazard table so the tick's downgrade and named notice fire on real lots (`src/farmbench/engine/livestock-depth.ts:193-240`, `src/farmbench/engine/livestock-tick.ts:656-688`).

## RF-5 — Ration score / cover days / hazard warnings missing from main observation (Medium, NEW)

- Evidence: `HerdObservation` and the `herds` map carry only id/species/head/feedReserveKg/healthPct/waterReserveL/productUnits/avgWeightKg/lactationDay/breeding/calvingDue (`src/farmbench/engine/observe.ts:189-206,684-724`). The data exists but only via on-demand `manage_livestock action=reserves|growth_curve` (`src/farmbench/tools/livestock/registry-livestock-depth.ts:130-172`) and `get_herd_status`. Forage alerts do reach `alerts` (`src/farmbench/engine/observe.ts:927`). Overlaps sibling SP-8.
- Impact: an agent reading only `get_observation` cannot see cover days, condition, FCR, bunk adequacy or a feed hazard before a shortage kills.
- Fix: add `conditionScore`, `feedDaysRemaining`, `waterDaysRemaining`, `rationComplete`, `frozenWaterFraction`, hazard/bunk codes and `readyForMarket` to `HerdObservation`; add a short-cover opportunity in `src/farmbench/engine/profit-opportunities.ts`.

## RF-6 — Day-1 zero reserves cause ~25% immediate attrition (Medium, NEW)

- Evidence: buying 20 swine / 10 sheep on day 1 left 15 / 9 by day 2 morning; a 40-head buy left ~30, before any ration action. Opening and purchased herds start with `feedReserveKg: 0`, `waterReserveL: 0`; `dailyMortality` water term is `0.035 × (1 - sufficiency)` (`src/farmbench/engine/livestock-reserves.ts:176-237`) and the tick adds baseline night mortality (`src/farmbench/engine/livestock-tick.ts:770-783`). Same as sibling SP-19.
- Fix: seed a one-day reserve on purchase in `buyLivestock` (`src/farmbench/tools/livestock/registry-livestock.ts:26`) or raise an urgent `WATER_URGENT` notice on the buy result and in `buildObservation`.

## RF-7 — Water sizing and bunk discipline only apply through hidden args / flat penalties (Medium, PARTIAL)

- Evidence: `sizeWater`'s published curve (`src/farmbench/engine/livestock-ration.ts:354-375`) is reduced to a one-time 0.7 `qualityScore` cap (`src/farmbench/tools/livestock/registry-livestock.ts:1130-1134`) plus a flat `+0.5` night health penalty (`src/farmbench/engine/livestock-husbandry.ts:247-258`); freeze is a leading notice while the tick applies `waterAvailability` separately (`src/farmbench/engine/livestock-tick.ts:689-691`). Bunk intake discount is graded (`:607-632`, husbandry `:275-287`) but the input arg is undiscoverable (RF-3).
- Fix: consume the full `sizeWater` result in `herdDiscipline` and the tick; quote the same `waterAvailability` multiplier in the freeze notice; publish all sizing args (RF-3).

## RF-8 — FCR is not a scored efficiency; gain stops at the cap (Low, NEW)

- Evidence: FCR affects `feedGainKg` and time-to-market (`src/farmbench/engine/livestock-tick.ts:844-863`), but `avgWeightKg` is capped at `CAP_WEIGHT_KG` (`:860-863`) and `scoreFarmRun`/`computeNav` (`lat.md/scoring#NAV and outcomes`) have no feed-efficiency bucket. Probe: herd sat at 140 kg for ~185 days while feed continued. `daysToMarket` from `speciesStageReport` (261 days at 7 kg) conflicts with calibrated `swine_finish.daysToMarket = 120` (`src/farmbench/engine/calibrated-livestock.ts:45`).
- Fix: add a cumulative feed/gain ledger and `gainPerKgFeed` to `HerdObservation` and NAV; reconcile the two `daysToMarket` figures; publish `readyForMarket` from `cohortStatus` (`src/farmbench/engine/livestock-health.ts:260`).

## RF-9 — Species-key divergence across ration/growth/calibration tables (Low, NEW)

- Evidence: `SPECIES_GROWTH_CURVES` uses `swine`/`feedlot` (`src/farmbench/engine/livestock-growth.ts:52-75`); `SPECIES_LIFECYCLE_BASELINES` uses `swine_finish`/`beef_feedlot` (`src/farmbench/engine/calibrated-livestock.ts:41-79`). The tick bridges via `CALIBRATED_SPECIES_BY_ID` (`src/farmbench/engine/livestock-tick.ts:726`) but public helpers do not, so `weightAtAgeKg('swine_finish', ...)` returns 0. Overlaps sibling SP-2.
- Fix: introduce a shared canonical species alias map and route `weightAtAgeKg`, `speciesStageReport`, `feedForGainKg` and ration lookups through it.

## Verified working (post-v2 / current implemented state)

These are not findings; they are confirmed-live mechanics that earlier cross-persona passes established and that this audit re-verified on seed 1:

- `evaluateRation` / `SPECIES_RATIONS` / `TMR_COMPONENTS` wired into feed handler and night tick (`src/farmbench/engine/livestock-ration.ts:53-98,175-227`; `src/farmbench/engine/livestock-husbandry.ts:145-159`).
- Calibrated FCR, start/cap weights and daily gain ceiling wired into tick growth (`src/farmbench/engine/calibrated-livestock.ts:41-89`; `src/farmbench/engine/livestock-tick.ts:726-731,843-863`).
- `thermalBandsForDay` / `mitigateThermalLoad` / `heatIntakeFactor` live in tick and husbandry (`src/farmbench/engine/livestock-ration.ts:723-727,743-813`; `src/farmbench/engine/livestock-tick.ts:153-158`; `src/farmbench/engine/livestock-husbandry.ts:327-348`).
- `waterFreezeFraction` shared by tick, water operations and grazing (`src/farmbench/engine/livestock-reserves.ts:88-98`; `src/farmbench/engine/livestock-tick.ts:182,690`).
- `mineralBalancingDose` → `applyMineralTick` → night tick; `assessCopperPoisoning` → `manage_livestock action=minerals` (`src/farmbench/engine/livestock-nutrition.ts:100-132,225-242,420-483`; `src/farmbench/tools/livestock/registry-livestock-followups.ts:541`).
- `mix_tmr` composes a real `tmr-ration` lot (`src/farmbench/tools/registry/inputs.ts:365-503`); `baleForage` mints ordinary hay/silage lots consumed by the ration path (`src/farmbench/engine/forage.ts:443-497`); forage budget/cover via `manage_forage` (`src/farmbench/tools/registry-work-order-forage.ts:79-149`).
- `reserveQualityReport`, `growth_curve`/`cohortStatus`, `get_herd_status` and `snapshot` provide read paths for cover, growth, minerals, care and NAV.

## Fix sequence (locally implementable first)

1. RF-3 (schema args) and RF-2 (physical mix) — unlock honest execution of the tech tree.
2. RF-4 (catalog hazard mapping) and RF-5 (observation fields) — make hazards and shortages visible before they land.
3. RF-6 (day-1 reserve) and RF-7 (graded water/bunk) — stop avoidable attrition and make discipline continuous.
4. RF-8/RF-9 (efficiency metric, alias map) — give the strategy a scoreboard and consistent names.
5. RF-1 — external economic calibration and a published profitability floor.
