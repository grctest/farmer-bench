# Gate 3 - Progressive and bounded

**Verdict: Pass with caveats (source-verified).** Each degradation accumulates across ticks
under explicit clamps and integer head/cash, and no single call can jump to an unbounded outcome.
The caveat is manure mass, which has no economic or physical cap (only a finite-number check).

## Trace tuple

| Trace element | Evidence |
|---|---|
| Public tool/action and schema | Repeated `manage_livestock feed/water/treat`, `apply_manure`, `remove_manure`; or simply `end_phase`/`end_day` to let Night run |
| Registration/availability predicate | `M/A/E` for mutations; Night path unconditional once the livestock system is assembled |
| Handler | As gate 2 |
| Engine mutation | `livestock-tick.ts#advanceHerdForTick`; `livestock.ts#updateLivestock`; `livestock-tick-helpers.ts#settleMortality`; `livestock-reserves.ts#conditionDrift`/`#dailyMortality`; `livestock-disease.ts#advanceHerdDisease`; `livestock-cohorts.ts#withinHerdIncidencePct`/`#advanceAnimalsSeir` |
| Scheduler/Night caller | Livestock system each tick; 4 ticks/day |
| Persisted state | `healthPct`, `conditionScore`, `tickMortalityDebt`, `disease.withinHerdPrevalencePct`, `disease.severity`, `individuals[].healthStatus`, `manureKg`, `feedReserveKg`, `waterReserveL`
| Observation/alert | Health/condition trend in `get_herd_status`; `HERD_PREVALENCE` notice when prevalence rises; `HERD_ATTRITION`; BCS history alert |
| Recovery action | Interrupt the accumulation with feed/water/treat/clean; some residual history stays (BCS history, treatment precision, pen history) |
| Buyer/disposal outlet | Terminal value is written down by mortality and priced at sale |
| Ledger/NAV settlement | Mortality write-down `livestockWriteOffEntries`; sale book-value settlement; feed expense as reserve is consumed |
| Source and evidence class | Symbols above; **source-verified** |

## Published clamps

| Quantity | Clamp | Symbol |
|---|---|---|
| Health | 0..100 | `adjustedHealthPct`, `updateLivestock` |
| Condition | 1..5 | `conditionDrift`, `bodyConditionScore` |
| Within-herd prevalence | 0..100 | `boundedPrevalencePct` |
| Within-herd incidence | 2 points/night | `WITHIN_HERD_INCIDENCE_CAP_PCT` |
| Within-herd mortality | 0.0005/night | `WITHIN_HERD_MORTALITY_CAP` |
| Mortality debt | -0.999..0.999, integer head drained | `settleMortality` |
| Heat intake | floor 0.35, max 1 | `heatIntakeFactor` |
| Thermal load multiplier | 0.75..1.25 | `advanceHerdForTick` |
| Mortality rate | 0..1 | `dailyMortality`, `updateLivestock` |
| Head | non-negative safe integer | `updateLivestock` |

## Progression (source-derived)

- 10 kg/head/day at FCR 6 gives ~1.667 kg gain/day; 380 kg to the 650 kg cap needs ~162 days,
  inside the 4-6 month cycle. Gain is `min(feedGain, cohortGrowthPotentialKg)` x
  `discipline.gainMultiplier`, so a short ration lowers gain rather than overshooting.
- A water shortfall of 50% adds ~0.0175 mortality/day plus condition/health drift; over weeks this
  crosses integer head through the debt accumulator.
- BRD prevalence grows by capped incidence and decays 10% per night; the herd's active-disease
  severity decays 0.01/night but a rising pen prevalence keeps a prevalence-only disease alive.

## Caveats

- `manureKg` is unbounded: `updateLivestock` adds `head x 5 kg` per tick with no ceiling (60 head =
  1,200 kg/day, ~438 t/year). Only `Number.isFinite` is enforced. This is bounded arithmetic, not
  a bounded physical quantity.
- Condition drift is applied only when `group.conditionScore` is defined; an unseeded herd gets
  the tick's `conditionScore` from `herdSufficiency`, so it is defined after the first tick.
- No runtime was run, so the numbers above are derivations from constants, not observed values.
