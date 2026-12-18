# Stage 2 — Gain math (FCR and daily-gain ceiling drive real liveweight)

**Claim under test:** `feedConversionAtWeight` and `dailyGainCeilingKg` drive real liveweight so a poor ration lowers sale weight, not just a notice.

## Evidence matrix

| Claim | Current source symbol | Evidence class | Gate(s) |
|---|---|---|---|
| Feed handler writes feed reserve, quality and a `feedLot` seam consumed at Night | `src/farmbench/tools/livestock/registry-livestock.ts:940-997` (`feed` handler); `src/farmbench/engine/livestock-husbandry.ts#herdDiscipline` | source-verified | Executed |
| Night tick uses calibrated species FCR (feedlot = 6.0) as the growth ratio | `src/farmbench/engine/livestock-tick.ts:1525-1529`; `src/farmbench/engine/calibrated-livestock.ts#SPECIES_LIFECYCLE_BASELINES` (`beef_feedlot.feedConversionRatio = 6`, `:85-90`); `#calibratedFeedConversionRatio` (`:270-273`) | source-verified | Effective |
| Gain = feed-per-head ÷ FCR, capped by `cohortGrowthPotentialKg`, then × `discipline.gainMultiplier`; `avgWeightKg` persisted | `livestock-tick.ts#finalizeHerdTick:549-563`; `src/farmbench/engine/livestock-health.ts#cohortGrowthPotentialKg:325-338` | source-verified | Effective, Settled |
| `dailyGainCeilingKg` is the live biological cap on nightly gain | `src/farmbench/engine/livestock-growth.ts#dailyGainCeilingKg:206-217`; used at `livestock-health.ts:336` | source-verified | Effective |
| `feedConversionAtWeight` is live but only in readouts (`speciesStageReport`, `registry-livestock-depth.ts:643`), not the Night tick | `livestock-growth.ts#feedConversionAtWeight:220-231`; `speciesStageReport:369-400` | source-verified | Observable (FL-03) |
| Ration/phase penalties multiply the same `gainMultiplier` | `livestock-husbandry.ts:275-354` (rationOutput `:292-293`, cattle-phase `:337-354`) | source-verified | Effective (FL-01) |
| Sale price is weight-derived (feedlot 463 c/kg × condition) | `registry-livestock.ts#liveSaleListedPriceCentsPerHead:2531-2545`; `src/farmbench/engine/livestock-breeding.ts#defaultCullPriceCentsPerHead:145-164`, `DEFAULT_CULL_PRICE_CENTS_PER_KG.feedlot = 463` (`:132`) | source-verified | Effective |
| Feed cost posts to ledger; feed consumed is state-derived | `livestock-tick.ts:679-701` (`feed` debit / `inventory` credit) | source-verified | Settled |

## Complete end-to-end trace

- **Public tool / exact schema:** `manage_livestock` (order 81, domain `livestock`, phase `M/A/E`, `action: feed`). The generated provider schema (`input-schema-fallbacks.ts#fallbackArgKeysFor`) admits `components`, `rationId`, `inventoryLotId`, `quantityKg`, `bunkCmPerHead`, `transitionDays`/`transition_days`, `moldRisk`, `phase`, `cohortId`/`animalIds`/`tag` scoping (per `livestock.ts:97` and `registry-livestock.ts:689-809`). Read tools: `manage_livestock action=growth_curve|age_class|cohort|batch_status`, `get_observation`, `get_profit_levers`.
- **Registration & availability predicate:** `livestock.ts:88-102` — `manage_livestock` has `available: state.livestock.length > 0` and `prerequisite: 'livestock'`; domain activated by the stage-1 purchase (`active-domains.ts:13-15`). All these tools are in one registry and provider-visible (`registry.ts#providerVisibleTools:968-970`).
- **Handler:** `registry-livestock.ts` `feed` branch — validates ration completeness, debits backing inventory lots, credits `feedReserveKg`/`feedReserveValueCents`, stamps `feedQuality`, `feedLot.phase`, bunk space, `lastRationChange*` (`:655-1054`). Read branches call `speciesStageReport` (`registry-livestock-depth.ts:199-204,643`) and `cohortStatus` (`registry-livestock-husbandry.ts:200-208`).
- **Engine mutation:** `avgWeightKg` is mutated on Night in `finalizeHerdTick` (`:553-563`): `feedGainKg = feedConversionGainKg(feedConsumedKg/feedHeadCount, ratio)` with `ratio = calibratedFeedConversionRatio('feedlot') = 6`; gain capped by `cohortGrowthPotentialKg` (which itself calls `dailyGainCeilingKg`), scaled by `discipline.gainMultiplier`; new weight = `min(CAP_WEIGHT_KG[species], startingWeight + gainKg)`.
- **Scheduler / Night caller:** `src/farmbench/engine/tick.ts#runTick` → standard systems → `src/farmbench/engine/livestock.ts#updateLivestock` → `advanceHerdForTick` → `finalizeHerdTick`; `herdDiscipline` is computed in the same Night pass (`livestock-tick.ts:855`).
- **Persisted state & invariants:** `avgWeightKg` on `HerdState`; `CAP_WEIGHT_KG['feedlot'] = 650` (`livestock.ts# CALIBRATED_CAP_WEIGHT_KG:81-84`); night invariant gate checks finite/non-negative livestock values.
- **Observation / alert:** `cohortStatus` (`:363-400`) publishes `dailyGainKg`, `daysToMarket`, `readyForMarket`, `feedConversionRatio = calibratedFeedConversionRatio(species)`; `speciesStageReport` publishes `dailyGainKg` and `feedConversionRatio = feedConversionAtWeight(weight)`; night notices include `cattle phase missed ... growth checked at night` (`livestock-husbandry.ts:350-352`).
- **Ledger / NAV settlement:** feed consumed debits `feed` / credits `inventory` (`livestock-tick.ts:683-701`); live sale revenue uses weight-derived per-head price (`registry-livestock.ts:2753-2801`), so a poor ration physically lowers sale proceeds. NAV reads herd book value and live value through `src/farmbench/engine/scoring.ts`.
- **Exact source symbol (owners):** `src/farmbench/engine/livestock-tick.ts#finalizeHerdTick`; `src/farmbench/engine/livestock-health.ts#cohortGrowthPotentialKg`; `src/farmbench/engine/livestock-growth.ts#dailyGainCeilingKg, feedConversionAtWeight, speciesStageReport`.

## Gate verdict

| Gate | Verdict |
|---|---|
| Exposed | Pass — `manage_livestock` and read tools registered once, schema admits the feed/ration args |
| Reachable | Pass — domain active after stage 1; feed lots purchasable from catalog |
| Executed | Pass — feed handler → Night tick → persisted `avgWeightKg` |
| Effective | Pass with degradation — gain is real, but FL-01 (phase) and FL-05 (restock weight) distort it |
| Observable and recoverable | **Partial** — FL-03: two readouts disagree on FCR; the `growth_curve` readout disagrees with the Night tick |
| Settled and durable | Pass for a single batch; FL-05 breaks restock value |
| Repeatable and economical | Technical support Pass; economic viability **not re-probed** (no dispatcher run). Static source arithmetic: 380→650 kg needs ~270 kg gain; at calibrated FCR 6 that is ~1,620 kg feed/head; at cattle-grain 30 c/kg + hay 18 c/kg a complete ration is plausible; sale at 463 c/kg × 650 kg ≈ 300,950 c/head vs 120,000 c purchase. This is **source-derived plausibility only**, not proof of a profitable 365-day dispatcher path. |

## Findings touching this stage

- **FL-01 (Medium, still open):** cattle-phase haircut applied to feedlot (`livestock-husbandry.ts:337-354`) multiplies `gainMultiplier` by 0.8 while herd day-age ≤ 365 — ~185 days of a 365-day finishing season started at 180 days of age.
- **FL-03 (Low, still open):** `growth_curve`/`age_class` (`speciesStageReport`) reports `feedConversionAtWeight` = 6.2 (380 kg) → 7.2 (650 kg) for feedlot, while the Night tick and `cohortStatus` use 6.0.
- **FL-05 (Critical):** restock does not weight-average `avgWeightKg`, distorting both gain trajectory and sale value.
