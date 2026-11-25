# Findings and fixes — nutrient-sufficiency uptake farmer (v2)

Original source audit; no live model provider used.

## Severity summary

| ID | Severity | Title | Stages |
|---|---|---|---|
| N-01 | Medium-High | Live sufficiency / limiting nutrient / uptake progress not observable; `get_nutrient_status` returns static strings | 1,3,4 |
| N-02 | High | Seed 1 unprofitable; no nutrient-physiology counterfactual | 5 |
| N-03 | Medium | Fertilize results do not echo converted nutrient units | 2 |
| N-04 | Medium | Uptake peak / demand progress not surfaced for split-application timing | 3 |
| N-05 | Low | `nutrientCalibrationHooks` provenance not exposed to agents | 4 |

---

### N-01 — Medium-High — Live sufficiency is computed but never surfaced

- **Evidence:** `applyCropNutrientUptake` computes per-nutrient `sufficiency` and combined `nutrientQuality` (`src/farmbench/engine/crop-nutrients.ts:188-235,268-286`), but nothing persists them. `get_nutrient_status.sufficiency` is hard-coded: N → `'see get_corn_mrtn_n_rate_band for a calibrated band'`, P `≥12 → 'excessive'`, K `≥90 → 'adequate'` (`src/farmbench/tools/registry/observability.ts:1201-1210`). `FieldObservation`/`buildObservation` carry `ph` and N but no sufficiency (`src/farmbench/engine/observe.ts:124-192`, `observe-views.ts:1173-1219`).
- **Why it blocks:** the agent cannot tell which nutrient or pH is capping growth, so it cannot make the physiology decisions the persona exists to make.
- **Fix:** persist a bounded sufficiency/uptake seam on the stand and project it into `get_field_status`, `get_nutrient_status` and `FieldObservation` with `enablingTool` guidance; add a seeded low-P test.

### N-02 — High — Profitability and counterfactual gap

- **Evidence:** `docs/reference/scripted-year-baseline.json` seed 1 `profitCents: −470,673`, `profitable: false`. `ENVIRONMENTAL_LENSES` (`src/farmbench/runner/lifecycle-drivers-environmental.ts:6-13`) has only `soil_fertility` (pool levels).
- **Why it blocks:** no profitable example seed and no score-level proof that following uptake physiology pays.
- **Fix:** publish a profitable physiology baseline and add a timed-split vs blanket counterfactual with a NAV band.

### N-03 — Medium — Conversion receipt missing

- **Evidence:** `fertilizerNutrientApplication` returns real `NutrientApplication` kg/ha (`src/farmbench/engine/fertilizer.ts:32-66`) used by `crop-operations.ts:215-230`, but `fertilise_field` results report only product/rate.
- **Why it blocks:** the agent cannot reconcile the pool change from the tool call alone.
- **Fix:** include the post-efficacy `NutrientApplication` in `fertilise_field` result data.

### N-04 — Medium — Uptake peak/timing not exposed

- **Evidence:** `betaUptakePeak`/`nutrientDemandForGddInterval` and per-nutrient uptake progress are internal to `nutrient-demand.ts:475-568` and `crop-nutrients.ts:204-234`; only `gddAccrued` is observable.
- **Why it blocks:** the agent cannot time applications to the beta demand peak.
- **Fix:** expose `uptakeToDateKgHa`, `potentialToDateKgHa` and `demandPeakGdd` in `get_nutrient_status`.

### N-05 — Low — Calibration provenance hidden

- **Evidence:** `nutrientCalibrationHooks()` (`src/farmbench/engine/crop-nutrients.ts:56-161`) is returned in `applyCropNutrientUptake` results but no tool surfaces it.
- **Why it blocks:** minor — the agent cannot see the evidence status of the sufficiency magnitudes.
- **Fix:** include a compact `calibration` note in `get_nutrient_status`.

## Resolved since the prior audit (verified, not reported as gaps)
- Beta uptake curves are live in the standard tick (`crop-nutrients.ts:165-287` → `nutrient-demand.ts:331-541`; `agronomy.ts:695-706`) — previously flagged as dead.
- `phQualityFactor` is applied at settlement (`agronomy.ts:1201-1203`; `soil.ts:638-645`) — previously flagged as inert (F-01 "pH gate inert").
- Product conversion and pool mutation are real (`fertilizer.ts:32-66`; `crop-operations.ts:215-230`).
- Harvest export is capped by the pool (`crop-nutrients.ts:290`; CHANGELOG).
- A `soil_fertility` NAV counterfactual exists (`lifecycle-drivers-environmental.ts:36-49`) — the prior audit found no profit/counterfactual at all; a physiology-specific one is still missing (N-02).

## Recommended fix order
1. N-01 (perceive live sufficiency) — prerequisite for any physiology-driven agent decision.
2. N-02 (profitable seed + counterfactual).
3. N-03/N-04 (receipt and uptake timing) to make the loop legible.
4. N-05 (provenance) as a polish item.
