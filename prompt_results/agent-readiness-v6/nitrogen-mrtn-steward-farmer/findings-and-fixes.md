# Findings and fixes - nitrogen MRTN steward

Config: seed 1 (no run), `realism_v1`, `standard`, 365 days.

## N29-R1 - High - `fallPlan` is advertised, typed and never consumed by the rate builder

- **Evidence (SV):** `src/farmbench/tools/input-schema-fallbacks.ts` declares `fallPlan` (lines 845, 1699 with a typed object). `src/farmbench/engine/nutrient-recommendations.ts#cornNitrogenRecommendation` can consume `input.fallPlan` through `fallNitrogenAssessment`, and `src/farmbench/tools/work-order-planning.ts#fallNitrogenOrderCheck` assesses a fall plan, but no tool handler forwards a caller `fallPlan` into the builder: grep shows no reference under `src/farmbench/tools/registry-work-orders.ts`.
- **Impact:** the agent can send the documented argument and receive no fall-adjusted rate or retention credit; the key is silently ignored, violating the ignored-argument policy. Prior note N29-R1 reproduces.
- **Fix:** either wire `fallPlan` from `createFertilizerWorkOrder` into `cornNitrogenRecommendation` and persist it on the order, or remove it from the schema and reject it with `unsupportedArgs`. Prefer wiring: validate day/soil-temp/inhibitor through `fallNitrogenAssessment` and refuse `FALL_N_GATED`.
- **Positive regression:** a fall anhydrous order on day 280 at 8 C with an inhibitor receives the retention-adjusted rate.
- **Negative regression:** day 200 at 15 C is refused with `FALL_N_GATED` and no inventory/soil change.

## V29-04 - Medium - MRTN readout and fertilizer builder compute nitrate credit differently

- **Evidence (SV):** the readout (`src/farmbench/tools/registry/observe.ts:771`) calls `soilTestNitrateCredit(test, clock, field.cropStand !== undefined)`, while the builder (`src/farmbench/tools/registry-work-orders.ts:1452`) calls it with `false`. `src/farmbench/engine/soil-test.ts#soilTestNitrateCredit` applies a 30-day half-life only when `activeGrowingConditions` is true, so the readout can show a larger credit than the builder uses.
- **Impact:** the agent cannot reproduce the builder's final credited rate; the published `adjustmentsApplied` provenance is misleading.
- **Fix:** pass the same state-derived growing-conditions flag from both call sites, ideally through one helper (`authoritativeCreditedNRecommendation`).
- **Positive regression:** with a growing stand, readout credit equals the builder's credit for the same test.
- **Negative regression:** with no stand, both decay identically.

## N29-R2 - Low - Soybean/alfalfa credit bands are published but unwired

- **Evidence (SV):** `SOYBEAN_NITROGEN_CREDIT_BAND` and `ALFALFA_NITROGEN_CREDIT_BANDS` are exported; the soybean band is documented as embedded in the MRTN and only reported, and no caller consumes the alfalfa constant in this pass.
- **Impact:** an agent reading the constants cannot tell whether alfalfa credit is actually applied.
- **Fix:** wire alfalfa credits through `cornNitrogenRecommendation` or mark the constant advisory in its name/doc and surface it in readout provenance.
- **Positive regression:** corn after good alfalfa shows an alfalfa adjustment in `adjustmentsApplied`.
- **Negative regression:** corn after soybean shows the soybean credit exactly once.
