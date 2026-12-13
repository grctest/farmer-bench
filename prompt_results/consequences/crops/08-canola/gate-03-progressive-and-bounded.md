# Gate 3 - Progressive and bounded

Verdict: **Functional with a composition caveat.** Canola losses grow with exposure
and are clamped; the generic and canola-specific shatter curves both apply on the
same delayed harvest with no pinned product test (K3).

Audit identity: seed 1, standard ruleset, 365-day horizon, full observability,
herd livestock detail, baseline perturbation, standard difficulty, pragmatist
stance. No runtime probe was run.

## Trace tuple

| Element | Evidence |
|---|---|
| Public tool/action and schema | `harvest_field`, `manage_storage`, `sell_spot` |
| Registration and availability predicate | standard |
| Handler | `crop-completion-harvest.ts#applyHarvestCompletion`; `market-system.ts` Night |
| Engine mutation | stand quality; lot quantity/moisture/grade; storage loss |
| Scheduler/Night caller | `market-system.ts#createMarketSystem`; `agronomy.ts#createAgronomySystem` |
| Persisted state | lot `storageQuality`, `quantity`, `valueCents`, `grade`; stand quality history |
| Observation/alert | shatter alert, silo-heating notice, wet-limit notice |
| Recovery action | earlier harvest, aeration, drying |
| Buyer/disposal gate | `effectiveGradeForLot`; `settledLotPriceCents` |
| Ledger/NAV settlement | `postMarketRealizedLoss`; NAV |
| Source symbols | `crop-quality.ts#canolaShatterPct` (0.9/day + 0.4/wet night, cap 25%), `#CANOLA_SHATTER_MAX_PCT`; `timing-curves.ts#shatterLossFactor`; `harvest-moisture.ts#moistureCoupledHarvestLossPct`; `drying.ts#grainNightShrinkLoss`; `storage-logistics.ts#siloHeatingRisk` (oilseed 15%/15 C/12 h), `#SILO_HEATING_LOSS_RATE_PER_DAY` 0.002 |
| Evidence class | source-verified |

## Curves

| Loss | Formula | Bound |
|---|---|---|
| Generic shatter | `max(0, 1 - daysDelayed x (0.004 + dryness x 0.01))` | 0 |
| Canola-specific shatter | `days x 0.9 + wetNights x 0.4` | 25% |
| Moisture-coupled harvest loss | 0.4/pt above safe (8-10%), 0.3/delayed day + base | helper clamp |
| Night shrink | canonical per-lot curve on bushels, `storage_sensitive` 1.25 | proportional |
| Silo heating | moisture >15%, temp >15 C, wet hours >12; 0.002/day | lot quantity |
| Mycotoxin | 14% wetness baseline, catalog-scaled coefficient | 0..100 |

The 5.5 lb/ac rate and 0.65 stand bound the yield ceiling (60 bu/ac) through
`seedRateSeedsPerAcre` and `finalStandFraction`; a row-crop population default is
not applied.

## Caveat

`crop-completion-harvest.ts` applies `shatterLossFactor` to canola (only soybean
is excepted) and then multiplies `(1 - canolaShatter/100)`. The source comment
describes them as composing "alongside", but no test pins the intended product.
Filed as K3; carried from the prior audit's C1.
