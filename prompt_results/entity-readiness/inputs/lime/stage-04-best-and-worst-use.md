# Stage 04 — Best and worst use

## Scope

Verify good and bad use produce different outcomes: correct rate/timing/window
improves the intended variable, while over-application, stale or out-of-window
use produces a documented penalty that is observable.

## State variables and thresholds (`source-verified`)

- `src/farmbench/engine/soil.ts#LIME_NEUTRAL_PH = 6.8`.
- `src/farmbench/engine/soil.ts#PH_OPTIMAL_BAND = {min: 6, max: 7}`; the yield
  quality factor `phQualityFactor(ph)` is 1 inside that band and falls linearly
  to 0.7 at pH 5.0 or 8.0.
- `src/farmbench/engine/soil.ts#applyLime`: `shift = min(1, t/ac ÷ 2)`; pH moves
  toward 6.8. The pH response saturates at **2 t/ac**.
- `src/farmbench/engine/soil-variable-rate.ts#limeRecommendationTonsPerAcre`:
  `round((targetPh − ph) × (1 + buffer/8) × 2, 2)` with default buffer 6.8
  (1.85 multiplier). This is not the inverse of `applyLime`.
- `src/farmbench/tools/registry-work-order-lime.ts#LIME_PH_CEILING = 7.0`,
  `#LIME_SUFFICIENCY_PH_MIN = 6.0`, `#LIME_HOPPER_CAPACITY_KG = 400`.
- `src/farmbench/engine/soil-grading.ts#LIME_STALE_DAYS_WITHIN_HORIZON = 274`;
  stale lime retains a 0.97 yield factor (`#limeStalenessYieldFactor`) in
  `#soilGradingQualityFactor` at harvest.

## Best use (source-derived arithmetic)

For an acidic field at pH 5.5 (e.g. after N acidification from the pH 6.5
opening; `acidificationPhDelta` = `min(0.5, lb N/ac × 0.0015)`):

- Full `phQualityFactor` is reached at pH 6.0. Required shift = 0.5 / 1.3 =
  0.385 → incorporated rate = 0.77 t/ac. Cost at catalog price 3,500¢/t:
  **$26.92/ac**.
- Neutral target (pH 6.8) is reached at the `applyLime` saturation rate of
  2 t/ac → **$70.00/ac**.
- 1 t/ac incorporated → shift 0.5 → pH 6.15 (already inside the optimal band).
- The default observation/VRA advisory (`LIME_VRA_TARGET_PH = 6.8`) recommends
  **4.81 t/ac** → **$168.35/ac**, which is 2.4× the saturation rate and 6.2× the
  rate needed for the full quality factor.

## Worst use (source-derived arithmetic)

- **Over-application**: rates above 2 t/ac (up to the schema cap 10 t/ac) produce
  no extra pH response. There is no refusal and no over-rate warning for rates
  above saturation; only the existing sufficiency advisory (`pH >= 6.0`) is
  emitted. Money is silently wasted — see L-02.
- **Surface without incorporation**: default `incorporationPlanned = false`
  applies 30% of the rate. At pH 5.0, 2 t/ac surface → pH 5.54
  (`phQualityFactor` 0.862); subsequent tillage adds only 20% of the remaining
  gap → pH 5.79 (`0.937`), never full — see L-03.
- **Applying in the 6.8–6.999 band**: `applyLime` moves pH *down* toward 6.8
  (e.g. pH 6.9 with 1 t/ac → 6.85), contrary to the documented response — see
  L-01.
- **Stale lime**: after 274 days without a soil re-test, `limeStaleStatus`
  reports stale and `limeStalenessYieldFactor` drags harvest quality to 0.97.
  A soil test inside the window clears the stamp (`hasRetest`).
- **Out-of-window**: pH ≥ 7.0 is refused (`LIME_AGRONOMIC_WINDOW_CLOSED`);
  weather/trafficability gates fire through `workWindowGateForOrder` (outdoor
  window). There is no crop-stage window for lime (unlike the organic/biogical
  amendments' `amendmentApplicationInWindow`).

## Observability of good vs bad use

- Observation exposes `ph`, `limeStatus`, `limeStale` and `limeAdvice`
  (`src/farmbench/engine/observe-alerts.ts#fieldDecisionProjection`).
- `limeAdvice` currently reports `expectedPhDelta` from the full rate, not the
  surface 30% rate, so the observed expectation diverges from a default surface
  booking (L-04).
- Over-application above saturation has no dedicated alert or code.

## Status

- Good vs bad use differs (pH and `phQualityFactor` respond; stale has a yield
  drag; pH ceiling and weather gates refuse).
- **But** the recommended rate is inconsistent with the response curve, the
  response reverses direction in 6.8–7.0, and over-application is not
  observable as a warning.
- Outcome: **partially functional** (`source-verified`).
- Runtime probe: not performed.
