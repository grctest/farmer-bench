# Stage 3 - Feeding and growth: the four-component swine ration and the growth curve

**Persona:** swine / pork farmer
**Fixed evidence setup:** seed `42` · ruleset `realism_v1` · opening `standard` · horizon `365` days
**Runtime:** not re-probed. Evidence classes below.

## Evidence matrix

| # | Claim | Evidence class | Source |
| --- | --- | --- | --- |
| 3.1 | `manage_livestock` is registered at order 81, phase `M/A/E`, available only when `state.livestock.length > 0`. | source-verified | `src/farmbench/tools/livestock/livestock.ts:88-102` |
| 3.2 | `feed` is handled first by the core action table (`feedLivestock`); `water`, `reserves` and `growth_curve` dispatch through the same `manage_livestock` entry (water in the core table, reserves/growth in the depth layer). | source-verified | `src/farmbench/tools/livestock/registry-livestock.ts:3631-3642, 399-425`; `src/farmbench/tools/livestock/registry-livestock-depth.ts:199-237` |
| 3.3 | The swine ration card requires all four of `cattle-grain`, `soy-meal`, `fodder-roots`, `mineral-mix` (substitute `silage`). Missing any component yields `RATION_INCOMPLETE` with `outputMultiplier` 0.7 (substitute) or 0.45, unless the agent opts into `allowIncompleteRation`. | source-verified | `src/farmbench/engine/livestock-ration.ts:44-89, 195-294`; `src/farmbench/tools/livestock/registry-livestock.ts:640-675` |
| 3.4 | Feeding persists `feedLot.components` on the herd; the Night discipline re-evaluates the persisted list (never a caller label) and multiplies gain/yield by the ration output multiplier. | source-verified | `src/farmbench/tools/livestock/registry-livestock.ts:970-989`; `src/farmbench/engine/livestock-husbandry.ts:278-299` |
| 3.5 | When the caller declares `components`, the debited kilograms are split **equally** across the named lots (`floor(quantityKg / components.length)` with the remainder to the first lots); the primary lot carries any remainder. No species-specific component proportion exists in the codebase. | source-verified | `src/farmbench/tools/livestock/registry-livestock.ts:843-891` |
| 3.6 | Feed reserves are consumed four times per day at `daily_feed_kg_per_head / 4` per phase, so a full day's ration is `2.5 kg/head`. | source-verified | `src/farmbench/engine/livestock-tick.ts:1341-1342`; `src/farmbench/core/calendar.ts:10` |
| 3.7 | Night growth is `feedConversionGainKg(feed consumed per head, GROWTH_RATIO)` capped by `cohortGrowthPotentialKg`, with `GROWTH_RATIO.swine = 3` from `SPECIES_GROWTH_CURVES.swine.feedConversionRatio`. | source-verified | `src/farmbench/engine/livestock-tick.ts:529-563`; `src/farmbench/engine/livestock.ts:50-84`; `src/farmbench/engine/livestock-health.ts:324-338` |
| 3.8 | The swine curve reaches market weight 140 kg at 120 days; at the catalog purchase age of 180 days `weightAtAgeKg` returns ~146 kg, which the 140 kg cap truncates. A bought herd therefore starts at the cap after its first tick. | source-verified (arithmetic) | `src/farmbench/engine/livestock-growth.ts:74-85, 178-203`; `src/farmbench/engine/livestock.ts:81-84`; `src/farmbench/catalog/data/animals/animals.json:112` |
| 3.9 | The herd average weight is recomputed from feed intake each phase but is only capped, never lowered to a newborn basis (see Stage 4). | source-verified | `src/farmbench/engine/livestock-tick.ts:529-563` |
| 3.10 | Water fill requires the `water_system` structure and a positive integer `quantityL` no greater than the remaining current-day need; drought raises the need by the published multiplier. | source-verified | `src/farmbench/tools/livestock/registry-livestock.ts:2110-2149, 2414-2449` |
| 3.11 | `reserves` returns `reserveQualityReport` over feed/water reserves, temperature, trough capacity and daily need, and emits the same low-quality / frozen / under-one-day alerts used by mortality. | source-verified | `src/farmbench/engine/livestock-reserves.ts#reserveQualityReport`; `src/farmbench/tools/livestock/registry-livestock-depth.ts:216-237` |
| 3.12 | `growth_curve` returns `speciesStageReport` from the persisted age/weight (age class, days to market, gain ceiling, FCR, mature weight). | source-verified | `src/farmbench/engine/livestock-growth.ts:368-400`; `src/farmbench/tools/livestock/registry-livestock-depth.ts:199-214` |
| 3.13 | `feedForGainKg` is exported but has no live caller; `livestock.ts` imports it without using it (the carried-open F13-01). | source-verified | `src/farmbench/engine/calibrated-livestock.ts:281-288`; `src/farmbench/engine/livestock.ts:6` |

## Per-stage trace

- **Tool / schema:** `manage_livestock` actions `feed`, `water`, `reserves`, `growth_curve`;
  alias tool `manage_water` rewrites to `action=water`.
- **Registration / availability:** one `manage_livestock` entry; livestock domain needed;
  `manage_water` is a second tool name over the same handler.
- **Handler:** `feedLivestock`, `waterLivestock`, `manageLivestockDepth`.
- **Engine mutation:** inventory draw and `feedLot`/`feedQuality` writes; reserve writes;
  `updateLivestock` reserve consumption and `finalizeHerdTick` weight/health; `herdDiscipline`
  ration multiplier.
- **Scheduler / Night caller:** the livestock tick runs in every phase and validates fully on
  Night; no separate feed Work Order exists for livestock.
- **Persisted state / invariants:** `HerdState.feedReserveKg/feedReserveValueCents`,
  `feedQuality`, `feedLot`, `waterReserveL`, `waterQuality`, `avgWeightKg`, `healthPct`;
  invariants require non-negative reserves and a 0..100 health value.
- **Observation / alert:** `get_herd_status` (feed/water reserve, cover days, bunk space,
  frozen waterers), `reserves` report, `growth_curve` report.
- **Ledger / NAV:** feed consumed posts `feed` debit / `inventory` credit in
  `finalizeHerdTick`; no cash leaves for own-stored feed at consumption (it was paid at purchase).
- **Source symbols:** `feedLivestock` (`src/farmbench/tools/livestock/registry-livestock.ts:513`),
  `evaluateRation` (`src/farmbench/engine/livestock-ration.ts:195`),
  `finalizeHerdTick` (`src/farmbench/engine/livestock-tick.ts:462`).
- **Evidence class:** source-verified.

## Stage result

Feeding, watering, reserve reads and growth reads are exposed and reach real engine state, and
ration completeness feeds the Night gain multiplier. The stage is **partially functional**
economically:

- The four-component card is physically debited as 25% of kilograms per component, so a 250
  kg/day ration for 100 head consumes 62.5 kg of `mineral-mix` ($125/day at 200 c/kg) - the
  most expensive component dominates the bill with no published biological basis (SW-08).
- A purchased herd is already at the 140 kg cap, so the feed-conversion curve has no headroom
  to demonstrate (SW-12). Growth only matters for animals born on the farm, whose weight basis
  is the Stage 4 defect (SW-02).
- The stage-scoped FCR tables (nursery 1.8, sow 6) cannot be reached because no herd ever
  carries those role ids (SW-04).
- `feedForGainKg` remains a published helper with no live caller (F13-01).
