# Gate 3 — Progressive and bounded

**Verdict: Functional.**

## Trace tuple

| Element | Evidence (source-verified) |
|---|---|
| Public tool / schema | Repeat `graze_paddock`, skip `parasite_check`/`hoof_check`, skip feeding, repeat `minerals`/`feed` with `mineral-mix`, overstock via lambing. |
| Registration / availability | All live (Gate 1). |
| Handler | Night tick + grazing/chore/mineral handlers. |
| Engine mutation | `parasiteLoad` clamped `[0,1]`; `healthPct` clamped `[0,100]`; `conditionScore` clamped `[1,5]`; `mortalityDebt` clamped `[-0.999,0.999]` with integer head loss only when `|debt| ≥ 1`; `copperDoseStamps` sliced to `MAX_COPPER_DOSE_STAMPS = 16`; `treatments` withdrawal is a bounded tick countdown. |
| Scheduler / Night caller | `advanceHerdForTick`/`settleMortality`/`advancePaddocksNight`/`advanceSpeciesChoresNight`/`advanceHerdDisease`. |
| Persisted state | Every accumulating field is bounded (see above) and grows monotonically under neglect. |
| Observation / alert | Threshold alerts: `PADDOCK_PARASITE_LOAD` at `load ≥ 0.3`; `HERD_ATTRITION`; `HERD_PREVALENCE`; `species:*:missed` at `2 × intervalDays`; `mineral:copper` high/severe. |
| Recovery action | Bounded reversal per gate (rest 21 d, `parasite_check`, `hoof_check`, `sheep-mineral`, `drench`, `treat`, `clean_incident`). |
| Buyer / disposal gate | Accumulated health/condition/withdrawal feed `sheepCarcassGradeForHerd`, `woolGradeForHerd`, `livestockSaleGate`. |
| Ledger / NAV | Cost postings are per-occurrence; no unbounded interest; `mortalityDebt` carries at most one head of fractional debt. |
| Exact symbols | `livestock-tick.ts#advanceHerdForTick`; `livestock-husbandry.ts#parasiteLoadForHerd`; `livestock-tick-helpers.ts#settleMortality`; `livestock-nutrition.ts#applyNightlyCopperDose`, `#applyCopperPoisoning`. |
| Evidence class | **source-verified**. |

## Clause check

- **Parasite pressure**: `parasiteLoadForHerd` derives `healthPenaltyPerDay =
  round(load × 0.3, 2)`, `intakeFactor = 1 − 0.25 × load`,
  `fecTargetEpg = round(load × 1500)`; `PARASITE_CONSEQUENCE_MORTALITY_SHARE =
  0.0001`/night. Values clamp at `ParasiteLoad ⊂ [0,1]`.
- **Lameness**: `lamenessScoreForHerd` is a clamped 0..3 score (stale footbath
  in wet +1, stale footbath + crowding > 1 +1, health < 75 or disease +1);
  `LAMENESS_HEALTH_PENALTY = 0.25`/night when score ≥ `LAMENESS_CULL_SCORE = 2`
  and no parasite programme (managed leg uses `programmePenalties`).
- **Copper**: dose stamps capped at `16`; `COPPER_DOSING_PER_HEAD_CAP = 100`
  head attribution, above which `copperAttributionCapped` is set and a clamped
  group withdrawal applies; mortality `0.2` share; withdrawal 28 d (112 ticks).
- **Mortality debt**: integer head loss only; debt clamped to `±0.999`.
- **Overstocking**: `overstockingConditionPenalty` and
  `overstockingMortalityUplift` scale with density over `sustainableAuPerHa`
  and are bounded by their published functions.
- **No instant arbitrary reset**: no path clears `healthPct` back to 100 or
  removes a treatment withdrawal early; no unbounded integer grows.

## Gate verdict

**Functional** — all progressive consequences are explicitly clamped and no
free reset exists.
