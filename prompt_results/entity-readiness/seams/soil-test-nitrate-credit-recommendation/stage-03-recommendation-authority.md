# Stage 3 - Recommendation authority

`authoritativeCreditedNRecommendation` consumes the same soil-test nitrate credit
in the advice readout and the fertiliser order - never a separately invented
value - but the two consumers treat freshness differently.

## Evidence matrix

| Attribute | Value | Evidence |
|---|---|---|
| Authority | `authoritativeCreditedNRecommendation` wraps `cornNitrogenRecommendation` | source-verified `src/farmbench/engine/nutrient-recommendations.ts:462-483` |
| Credit input | `soilNitrateLbNPerAcre` enters the credit sum | source-verified `nutrient-recommendations.ts:608`, `:629-635` |
| Advice caller | `get_corn_mrtn_n_rate_band`: latest completed test -> `soilTestNitrateCredit(..., field.cropStand !== undefined)` -> kg/ha * `KG_HA_TO_LB_ACRE` | source-verified `src/farmbench/tools/registry/observe.ts:753-800` |
| Advice adjustments | `adjustmentsApplied: ['soil_test_nitrate']`, adjusted min/max | source-verified `observe.ts:800-830` |
| Order caller | `createFertilizerWorkOrder`: latest completed test -> `soilTestNitrateCredit(..., false)` -> `nitrateCreditDecay(measuredLb, ageDays, halfLifeDays)` | source-verified `src/farmbench/tools/registry-work-orders.ts:1440-1464`, `:1484` |
| Order enforcement | warns `corn_underfed` when the requested rate is below the credited rate; does not override the rate | source-verified `registry-work-orders.ts:1490-1498` |
| Decay helper | `nitrateCreditDecay = initial * 0.5 ** (days / halfLife)` | source-verified `src/farmbench/engine/nutrient-timing.ts:129-144` |
| Test creation echo | stand-gated credit reported as `appliedNitrateCreditKgHa` | source-verified `field-work.ts:1267-1281` |
| Caller nitrate | no tool accepts one; both callers read `field.soilTests` | source-verified `observe.ts:760-770`, `registry-work-orders.ts:1440-1452` |

## Trace

Advice: state test -> `soilTestNitrateCredit` with stand-gated freshness ->
lb/ac -> `authoritativeCreditedNRecommendation` -> adjusted band
(`observe.ts:767-830`). Order: state test -> `soilTestNitrateCredit(..., false)`
(freshness 1) -> `nitrateCreditDecay(measured, age, 30)` -> lb/ac -> the same
authority (`registry-work-orders.ts:1452-1484`). Settlement: stand-gated
freshness (`soil-test.ts:545-549`). Both callers read the test from state, so no
caller can inject a nitrate value.

## Gates

- Exposed: **pass** - both tools are registered and provider-visible.
- Reachable: **pass** - requires an available test on a corn field.
- Executed: **pass** - the authority is called by both handlers.
- Effective: **partial** (F2) - with no standing crop, advice and settlement use
  freshness 1 while the order path always decays. On an old test over a bare
  field the displayed/settled credit is full but the enforced N rate is decayed.
  With a standing crop all three agree (same 30-day half-life formula).
- Observable: **pass** - the band response lists applied credits and kinds;
  the order response carries the recommendation and warnings.
- Durable: **pass** - both are read-only over persisted state.
