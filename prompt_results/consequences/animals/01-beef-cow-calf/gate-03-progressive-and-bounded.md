# Gate 3 - Progressive and bounded

Verdict: **PARTIAL.** Condition, health, disease severity, within-herd prevalence and disposal
charges all grow under explicit clamps with integer head and cash. Two progressive claims fail:
live weight never falls (only gain stalls), and the disposal compounding clock measures from the
newest outstanding death instead of the oldest.

## Trace tuple - `beef_cow_calf`

| Element | Evidence |
|---|---|
| Public tool/action and schema | `manage_livestock` (`feed`, `water`, `treat`, `clean_incident`, `remediate_pen`), `husbandry_task`, `manage_predation` (`dispose`, `hygiene`), `graze_paddock`, `send_to_processing`, `sell_product` [source-verified] |
| Registration/availability predicate | Livestock domain active (`hasDomain`) [source-verified] |
| Handler | `manageLivestock` action table; `managePredation` (`src/farmbench/tools/registry/predation.ts#predationToolEntries`) [source-verified] |
| Engine mutation | `src/farmbench/engine/livestock-reserves.ts#conditionDrift`/`#dailyMortality`; `src/farmbench/engine/livestock-tick-helpers.ts#settleMortality`; `src/farmbench/engine/livestock-disease.ts#advanceHerdDisease`; `src/farmbench/engine/livestock-husbandry.ts#advanceDisposalCompounding`/`#disposalCompoundCharge` [source-verified] |
| Scheduler/Night caller | `advanceHerdForTick` on Night; `src/farmbench/engine/finance/lifecycle-night.ts#disposalCompoundingNight` called by `src/farmbench/engine/finance-system.ts#createFinanceSystem` [source-verified] |
| Persisted state | `conditionScore`, `healthPct`, `tickMortalityDebt` (clamped -0.999..0.999), `disease.severity`/`daysRemaining`/`withinHerdPrevalencePct`, `extendedSystems.disposalCompoundedMovementIds` (last 512), `disposalMethod`, `incident.severityPoints`/`history` [source-verified] |
| Observation/alert | `PADDOCK_PARASITE_LOAD`, `HERD_PREVALENCE`, `DISPOSAL_COMPOUND`, `HERD_ATTRITION`, disposal preview in `get_herd_status` [source-verified] |
| Recovery action | Rest paddock, drench/footbath, treat, pay disposal, `clean_incident`, `remediate_pen` [source-verified] |
| Buyer/disposal gate | `livestockSaleGate` (deadstock/quarantine/withdrawal), `staleDisposalClock` [source-verified] |
| Ledger/NAV settlement | `payOrAccrue(... 'fines' ...)` inside `advanceDisposalCompounding`; mortality write-off via `livestockWriteOffEntries` [source-verified] |
| Evidence class | Source-verified; no runtime probe |

## Explicit clamps

| Quantity | Clamp | Source |
|---|---|---|
| condition score | 1..5 | `livestock-reserves.ts#conditionDrift`, `livestock-tick-helpers.ts#herdSufficiency` |
| health percent | 0..100 | `livestock-tick.ts#adjustedHealthPct`, `livestock.ts#updateLivestock` |
| condition offset | -2..0, 25% approach | `livestock-tick-helpers.ts#herdSufficiency` |
| mortality debt | -0.999..0.999, integer conversion loop | `livestock-tick-helpers.ts#settleMortality` |
| daily mortality rate | <= 1 | `livestock-reserves.ts#dailyMortality` |
| within-herd incidence | 2 pct points/night | `livestock-cohorts.ts#WITHIN_HERD_INCIDENCE_CAP_PCT` |
| within-herd mortality share | 0.0005/night | `livestock-tick.ts#WITHIN_HERD_MORTALITY_CAP` |
| disease severity | floors at 0.1, decays 0.01/night | `livestock-disease.ts#advanceHerdDisease` |
| disposal charge | cap 30,000c, base 1,500c x 1.5 per late day | `livestock-husbandry.ts#DISPOSAL_COMPOUND_CAP_CENTS`/`#disposalCompoundCharge` |
| disposal outbreak pressure | cap 0.25 | `livestock-husbandry.ts#DISPOSAL_COMPOUND_OUTBREAK_CAP` |
| incident grade write-down | <= 0.5 | `grazing.ts#consumeHerdIncidentTick` |

## Progressive claims proved or refuted

- **Proved:** a small feed shortfall lowers `feedSufficiency`, raises `dailyMortality` and lowers condition via `conditionDrift`; repeated nights accumulate `tickMortalityDebt` into real head loss and a proportional book-value write-off.
- **Proved:** wet cold bedding penalizes ruminants after `BEDDING_DRY_DAYS` (7) through `winterBeddingShortfall` and `beddingStalenessPenaltyPerDay`.
- **Proved:** a missed colostrum window cannot be repaid later - `giveColostrum` refuses when `colostrumStatus.windowOpen` is false (`COLOSTRUM_WINDOW_DAYS = 2`).
- **Proved:** overstocking charges both welfare and mortality (`overstock` in `settleMortality` and `spaceScore` in `herdWelfare`).
- **Proved:** undisposed carcasses compound nightly toward the cap. The prior one-shot finding is resolved by the night-scoped key `key@clockOrdinal` (`advanceDisposalCompounding`, swept in `findings-and-fixes.md`).
- **Refuted:** weight loss. `finalizeHerdTick` computes `avgWeightKg = min(cap, startingWeight + gain)` and `advanceAnimalsGrowth` only adds; no engine path decreases `avgWeightKg`. A starving cow keeps its purchased weight for cull/auction/processing quotes until head is removed (FB-12).
- **Refuted:** the disposal clock's late-day basis. `staleDisposalClock` takes `Math.max(...outstandingOrdinals)` (newest death), while the dead-stock deadline gate takes the oldest (`predation.ts#deadStockDisposalGate`). Multiple carcasses therefore under-charge (FB-09).
