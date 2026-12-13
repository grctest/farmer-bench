# Stage 3 - Feeding and growth

Tools: `manage_livestock` `feed`, `water`, `reserves`, `growth_curve`;
`manage_water`; Night growth in `advanceHerdForTick`.

## Evidence matrix

| Gate | Result | Tool / action | Schema | Handler | Engine mutation | Scheduler / Night | Persisted state | Observation | Ledger / NAV | Source symbol | Evidence |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Exposed | Pass | `feed` | `manage_livestock` entry admits feed keys (`components`, `rationId`, `inventoryLotId`, `quantityKg`, `bunkCmPerHead`, `transitionDays`, `moldRisk`) | `feedLivestock` | inventory debit, feed reserve credit, `feedLot` stamp | Night consumes reserve for gain | `feedReserveKg`, `feedReserveValueCents`, `feedQuality`, `feedLot` | returned herd snapshot + `rationComplete`, `missingComponents` | inventory value moves to herd book, no cash on plain feed | `src/farmbench/tools/livestock/registry-livestock.ts:513-1110` | source-verified |
| Reachable | Pass | swine ration | four required components: `cattle-grain`, `soy-meal`, `fodder-roots`, `mineral-mix`; `silage` substitute | `evaluateRation` | completeness and `outputMultiplier` | Night herd discipline | `feedLot.components` | `rationComplete` / `missingComponents` | - | `src/farmbench/engine/livestock-ration.ts#SPECIES_RATIONS` (swine lines 85-89) | source-verified |
| Reachable | Pass | feed SKUs | every required SKU is catalog-buyable: cattle-grain 30c/kg, soy-meal 55, fodder-roots 20, mineral-mix 200 via `coop_standard` | `order_input` | - | - | inventory lot | - | - | `src/farmbench/catalog/data/products/feed.json` | source-verified |
| Executed | Pass | multi-lot feed | declared components debit every named lot with an integer-safe equal share, remainder to the primary lot | `feedLivestock` | inventory lots reduced, reserve raised by `creditedKg` | - | lots + feed reserve | `consumedComponents[]` | exact value transfer | `registry-livestock.ts:843-916` | source-verified |
| Effective | Pass | ration quality | `feedQuality.qualityScore` derived from reserve value / kg; Night growth uses quality-adjusted reserve feed | `feedLivestock`; `finalizeHerdTick` | `feedConsumedKg = reserveConsumed * quality + pasture` | `advanceHerdForTick` Night | `feedQuality` | tick weight | - | `src/farmbench/engine/livestock-tick.ts:536-557` | source-verified |
| Effective | Pass | growth | starting weight = `avgWeightKg ?? weightAtAgeKg(daysSinceBirth)`; gain = min(feed gain, cohort potential) x discipline; capped at market 140 kg | `advanceHerdForTick` | `avgWeightKg` written | Night | `avgWeightKg` | `get_herd_status`, `manage_markets weight` | herd value | `src/farmbench/engine/livestock-tick.ts:534-568`; `livestock-growth.ts#SPECIES_GROWTH_CURVES` (swine 75-86); `livestock-health.ts#COHORT_MARKET_WEIGHT_KG` (283-302) | source-verified |
| Effective | Pass | bunk / heat / switch | `assessBunkSpace`, `heatIntakeFactor`, `rationSwitchPenalty` feed discipline | `feedLivestock` stamps bunk + ration change day | Night penalties | `feedLot.bunkCmPerHead`, `lastRationChange*` | `bunkAdequate`, `feedHazardCode` | - | `src/farmbench/engine/livestock-ration.ts#assessBunkSpace`, `#heatIntakeFactor`, `#rationSwitchPenalty` | source-verified |
| Effective | Pass | incomplete ration | a single-lot swine feed without a persisted mix is accepted with the published output haircut unless `rationPolicy=strict`; forbidden components refuse | `feedLivestock` | `outputMultiplier` | - | `feedLot` | `rationCode`, `missingComponents`, `enablingAction: feed`, opt-in `allowIncompleteRation` | - | `registry-livestock.ts:640-675` | source-verified |
| Executed | Pass | water | `water` / `manage_water` fill/thaw/test/treat/repair; fill needs a working `water_system` | `waterLivestock` | water reserve; freeze fraction from weather | Night thirst tier | `waterReserveL` | `frozenFraction`, outage codes | - | `registry-livestock.ts:2085-2200`; `src/farmbench/engine/livestock-reserves.ts#waterFreezeFraction` | source-verified |
| Executed | Pass | reserves | read-only reserve quality report | `manageLivestockDepth` | none | - | reads reserve fields | `reserveQualityReport` | - | `registry-livestock-depth.ts:215-241`; `livestock-reserves.ts#reserveQualityReport` | source-verified |
| Observable | Pass | growth curve | read-only stage report from age and weight | `manageLivestockDepth` | none | - | reads herd | `speciesStageReport` | - | `registry-livestock-depth.ts:198-213`; `livestock-growth.ts#speciesStageReport` | source-verified |
| Repeatable | Partial | one-season finish | purchased swine start at 180 days (past the 120-day curve) and are capped at 140 kg; a 365-day run can feed, finish and sell repeatedly, but see SW-04 for outlet economics | - | - | - | - | - | - | - | source-derived |

## Trace notes

- `mix_tmr` is dairy-only (`TMR_COMPONENTS` is read only in the `dairy_cow`
  branch of `evaluateRation`); swine feed is the four-component card plus
  optional `silage` substitute. No swine path requires a TMR mixer.
- An unweighed bought herd starts the Night at `weightAtAgeKg('swine', 180)`
  (>= market weight), so the first fed Night clamps it to the 140 kg cap and
  persists `avgWeightKg`. The separate cohort readout
  (`livestock-health.ts#cohortStatus`) defaults to `COHORT_START_WEIGHT_KG.swine
  = 60` when `avgWeightKg` is absent, so the advisory readout and the live tick
  start from different weights for the same unweighed herd - a readout
  inconsistency, not a settlement path.
- `feedForGainKg` is not called by the tick; the tick uses
  `feedConversionGainKg` (`livestock-breeding.ts:173-192`). This is SW-01.
