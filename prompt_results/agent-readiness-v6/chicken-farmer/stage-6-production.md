# Stage 6 - Production

**Verdict: Partially functional**

The live daily tick does consume persisted poultry state: `herdSufficiency` calls `layerProductionFactor` for registered layer herds, and `productUnitsPerHead` multiplies the daily egg rate by light, shell, age, molt and laying-head terms. Accrual, feed/water cover, mortality and floor-egg aging all settle. The production *variable itself* is the problem: every registered term is a multiplier at or below 1, so the layer programme can only reduce output versus the unregistered baseline (CHK-01); molt suppression never buys a second lay curve (CHK-02); purchased restock head is invisible to the batches (CHK-04); and batch bird counts are not apportioned on mortality (CHK-16).

## Evidence matrix

| Claim | Evidence class | Source |
|---|---|---|
| The live tick computes `layerCycle` only for a registered layer herd | source-verified | `src/farmbench/engine/livestock-tick-helpers.ts#herdSufficiency` (lines 369-372) |
| Registered daily units = base x yield x wildlife x `min(1, layingHead/head)` x multiplier; unregistered = base x yield x wildlife | source-verified | `#productUnitsPerHead` (lines 566-578) |
| `multiplier` is the bird-weighted average of the per-batch lay multiplier; a molting batch is fixed at 0.15 | source-verified | `src/farmbench/engine/poultry.ts#layerProductionFactor` |
| Light factor is 0 at 10 h, 0.5 at 12 h, 1 at 14 h and above; shell factor is shell/100; age factor ramps 0.85 -> 1.0 over 150 days then falls to a 0.6 floor | source-verified | `#layerLayMultiplier`, `#layerAgeFactor` |
| Product units accrue four times per day (`/4`) scaled by the lower of feed and water sufficiency | source-verified | `src/farmbench/engine/livestock.ts#updateLivestock` (lines 267, 315-317, 339) |
| Feed and water cover are resolved per tick; frozen/undrinkable water is preserved physically but does not count toward production | source-verified | `#herdSufficiency`; `src/farmbench/engine/livestock-reserves.ts#reserveCoverageDays`, `#waterFreezeFraction` |
| Mortality settles head loss and a mortality debt from the calibrated daily rate plus shortfall/health/disease terms | source-verified | `src/farmbench/engine/livestock-tick-helpers.ts#settleMortality`; `src/farmbench/engine/livestock-reserves.ts#dailyMortality` |
| Housing density pressure is computed against the species cap (0.85 threshold), not the bound structure's capacity | source-verified | `src/farmbench/engine/livestock-tick.ts` (lines 1130-1133); `HERD_HOUSING_CAPS` |
| Uncollected eggs age nightly: litter/temperature drive breakage and contamination, and uncollected eggs suppress lay through broodiness | source-verified | `src/farmbench/engine/species-husbandry.ts#floorEggNightPatch`; `src/farmbench/engine/poultry.ts#floorEggDegradationFor`, `#broodinessSuppressionFor` |
| The Night pass raises `FLOOR_EGG_DEGRADED`, naming `perform_species_chore chore=collect_eggs` | source-verified | `#floorEggNightPatch` (lines 918-931) |
| Poultry observations publish `eggLay` (uncollected, layingHead, multiplier, enabling tool) and `flock` (registered, light, daysToMolt, molt recovery, enabling action) | source-verified | `src/farmbench/engine/observe-alerts.ts` (lines 4240-4261) |
| Mortality does not update `poultryCycle` batch bird counts | source-verified (defect) | `updateLivestock` returns `{...group, head, ...}` without a batch patch; `withUpdatedBatchCounts` runs only in `removeHeadAndValue` |
| `assertPoultryState` does not require the sum of batch bird counts to be <= herd head | source-verified | `src/farmbench/engine/state/invariants-livestock.ts#assertPoultryState` |

## Trace

| Trace element | Detail |
|---|---|
| Public tool / action | Daily production is engine-driven: `manage_livestock action=collect` withdraws the accrued units; `manage_poultry action=light/molt/status` change the multipliers; `perform_species_chore chore=collect_eggs` is an alternate draw. |
| Registration / availability | `manage_livestock` and `manage_poultry` are single `M/A/E` registrations; the livestock tick runs every phase through `src/farmbench/engine/systems.ts#createStandardSystems` -> `createLivestockSystem` (requires the animal catalog). |
| Handler | `#collectLivestock`; `#setLayerLightProgram`; `#startForcedMolt`. |
| Engine mutation | `updateLivestock` raises `productUnits`, consumes feed/water reserves, settles mortality and weight; `advanceLayerProgramNight` transitions rearing -> laying and clears molt after 45 days. |
| Scheduler / Night caller | `src/farmbench/engine/labor-system.ts#runNightDomainPasses` (lines 537-538) for the layer/hatchery passes; `src/farmbench/engine/livestock.ts#createLivestockSystem` for the daily tick. |
| Persisted state and invariants | `productUnits`, `productUnitsByProductId`, `poultryCycle.batches`, floor-egg seams, `healthPct`, `feedReserve*`, `waterReserveL`, `tickMortalityDebt`; `assertPoultryState`, `assertLivestock`. |
| Observation / alert | `eggLay`, `flock`, `poultryNextActions`, `poultryAlerts`, `FLOOR_EGG_DEGRADED`, `HERD_ATTRITION`. |
| Ledger / NAV settlement | Egg collection posts `inventory`/`livestock_sales`; feed value is consumed from the reserve (already an asset); mortality writes off herd value through `livestockWriteOffEntries`. |
| Evidence class | **source-verified** formulas; no runtime run, so actual 365-day egg totals are unproven. |

## Source-derived production arithmetic (not runtime evidence)

Assumptions: 60 layers, 100% health, full feed/water, no mortality, 320c/dozen, grade A.

| Case | Daily multiplier | Eggs/day | Gross cents/day |
|---|---|---|---|
| Unregistered | 1.0 | 51.0 | 1,360 |
| Registered, seeded at 14 h, day 0 | 0.85 | 43.35 | 1,156 |
| Registered, placed cohort at default 12 h / 96% shell, ageFactor 0.85 | 0.408 | 20.8 | 554 |
| Registered, peak (150 mature days, 14 h, 100% shell) | 1.0 | 51.0 | 1,360 |

The registered case can tie the unregistered baseline only at its peak; it is below it in every other period, and it falls to a 0.6 floor late in the cycle while the unregistered flock stays at 1.0.

## Findings touching this stage

- **CHK-01 (High)** - registered layer production is capped by the unregistered baseline.
- **CHK-02 (High)** - molt suppresses for 45 days without a lay reset.
- **CHK-04 (High)** - restocked head does not join the batches and only consumes feed.
- **CHK-16 (Low)** - batch bird counts drift above live head after mortality.
