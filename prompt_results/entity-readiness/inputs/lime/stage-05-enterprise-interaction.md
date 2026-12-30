# Stage 05 — Interaction with the enterprise

## Scope

Verify the lime effect reaches yield/quality at the right stage and that
dependent reads consume persisted truth rather than a caller's claimed
application.

## Effect chain (`source-verified`)

1. `applyLimeWorkOrder` persists `field.soil.ph` and `field.lime` on work-order
   completion (`src/farmbench/engine/crop-operations.ts`).
2. Every Night phase, `src/farmbench/engine/agronomy.ts` builds the per-field
   quality inputs and sets
   `nutrientQuality = cropNutrients.nutrientQuality × phQualityFactor(soil.ph)`.
   The same Night pass runs the zone path (`nutrientQuality: phQualityFactor(zoneSoil.ph)`).
3. `src/farmbench/engine/phenology.ts` accumulates the daily quality product
   (`qualityAccumulator` / `qualityHistory`) and closes the season integral
   (`seasonQualityIndex`), which multiplies `yieldPotentialPerAcre` at harvest.
4. Harvest settlement (`src/farmbench/engine/crop-completion-harvest.ts`) passes
   the persisted `field.lime` through `limeStaleStatus` into
   `soilGradingQualityFactor`, so stale lime retains a 0.97 yield factor while
   fresh or re-tested lime is neutral.
5. `get_soil_report` / `get_soil_status` and the observation field projection
   read `field.soil.ph` and `field.lime` from state; `recommend_lime` derives
   rates from measured/completed soil-test pH or `field.soil.ph`;
   `variable_rate_apply` for `productId: 'lime'` derives tons/acre from zone pH
   (`createLimeVraWorkOrders`) and ignores any caller rate.

## Persisted truth vs caller label

| Check | Result | Evidence class |
|---|---|---|
| Yield reads persisted pH | yes — `field.soil.ph` drives `phQualityFactor` at Night; harvest reads accumulated quality and `field.lime` | source-verified |
| VRA lime ignores caller rate | yes — `createLimeVraWorkOrders` passes `rateTonsPerAcre: undefined` and `tonsPerAcre` computed from pH | source-verified |
| Manual `apply_lime` rate | caller chooses, but bounded to `(0, 10]` t/ac; not a hidden state write | source-verified |
| Duplicate/no-op claim | a second application after liming has no pH effect but is still booked and charged; only an advisory warning | source-verified |
| Soil tests clear stale | `hasRetest` in `limeStaleStatus` compares test date to application date | source-verified |
| Herd state | lime has no direct herd read; any herd path goes through crop/forage yield, not a separate lime field | source-verified |
| Observation projection | `fieldDecisionProjection` and `get_soil_report` use persisted `field.lime` (with `limeStaleStatus`) | source-verified |

## Findings relevant to this stage

- **L-04 (Medium)** — `limeAdvice.expectedPhDelta` in `fieldDecisionProjection`
  is computed from the full rate, not the 30% surface default, so the field
  observation overstates the expected pH step for a default `apply_lime` call.
- **L-02 (High)** — VRA/observation default target 6.8 produces an advisory rate
  above the response saturation; dependent economics read a misleading number.

## Status

- Persisted truth reaches the crop quality/yield chain and the harvest grading
  factor; dependent reads do not trust caller claims.
- Outcome: **functional for propagation, partially functional for advice
  accuracy** (`source-verified`).
- Runtime probe: not performed.
