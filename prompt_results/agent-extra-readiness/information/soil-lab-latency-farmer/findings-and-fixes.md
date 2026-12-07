# Findings and fixes - soil lab latency

Counts: Critical 0, High 0, Medium 2, Low 3.

## SL-1 (Medium) - Nitrate credit never changes the applied N rate

- Evidence class: source-verified.
- File/symbol: `src/farmbench/tools/registry-work-orders.ts#createFertilizerWorkOrder` (`:1440-1498`); readout at `src/farmbench/tools/registry/observe.ts:686-819`.
- Why: the credit feeds `authoritativeCreditedNRecommendation` and the MRTN band, but the work order only appends a `corn_underfed` warning when the caller's rate is below it. The applied rate is unchanged.
- Exact fix: in `createFertilizerWorkOrder`, after computing `creditedNRecommendation`, either default the N rate to the credited recommendation when the caller omits `rate_lb_ac`, or reject a rate below the credited rate with a `RATE_BELOW_CREDITED_N` result code (opt-in `allowOverApplication: true` to bypass). Keep the warning for compatibility.
- Positive regression: with a completed nitrate test, `fertilise_field` with no rate applies the credited rate; a below-credit rate is refused.
- Negative regression: without a test, the legacy default rate and no warning are unchanged.

## SL-2 (Low) - `scout_field_visit` cannot vary soil sampling conditions

- Evidence class: source-verified.
- File/symbol: `src/farmbench/tools/registry/field-work-advisory.ts#soilTestSamplingConditions` (`:291-359`); `scout_field_visit` at `src/farmbench/tools/registry/info-economy.ts:592-668`.
- Why: conditions come only from fertilizer/manure work-order history, `soil.waterMm`/`saturation`, and weather. A scout visit writes scouting history and never touches those inputs, so the prompt persona's lever is inert.
- Exact fix: either document in `soil_test`'s description that scouting cannot affect sampling reliability, or let a scouting record's moisture/nutrient observation feed a bounded adjustment in `soilTestSamplingConditions`.
- Positive regression: a moisture scout on a waterlogged field visibly changes the derived `waterFilledPoreSpace` warning in a subsequent `soil_test`.
- Negative regression: a scout on a dry field leaves conditions identical.

## SL-3 (Low) - Caller `samplingConditions` are validated then silently unused

- Evidence class: source-verified.
- File/symbol: `src/farmbench/tools/registry/field-work.ts:1108-1132`.
- Why: the handler validates the argument and then ignores it, returning `ignoredArgs: ['samplingConditions']` only after the fact. An agent can spend effort shaping an argument that has no effect.
- Exact fix: reject the argument with `VALIDATION_ERROR` (documented) instead of accepting and ignoring it, or remove it from the schema; keep the `samplingConditionsSource: 'field_state'` field.
- Positive regression: passing `samplingConditions` returns a clear rejection naming `field_state` as the source.
- Negative regression: omitting the argument behaves exactly as today.

## SL-4 (Medium) - Nitrate credit settlement is not observable

- Evidence class: source-verified.
- File/symbol: `src/farmbench/engine/soil-test.ts#SoilTestRecord.nitrateCreditSettlement` (`:171-174`, `:557-563`); `get_soil_report` at `src/farmbench/tools/registry/observe.ts:943-1071`.
- Why: Night stamps `creditedKgHa` and `settledAt`, but no tool surfaces them (`rg 'nitrateCreditSettlement' src/farmbench` hits only `soil-test.ts`). `get_soil_report` still reports the prospective `nitrateCredit`, so an agent cannot tell pending from settled.
- Exact fix: in `get_soil_report`, include `nitrateCreditSettlement` (and a `creditSettled: boolean`) next to the `nitrateCredit` block at `observe.ts:1038-1058`.
- Positive regression: after one Night past `availableAt`, the report shows `creditSettled: true` with `settledAt` and the applied kg/ha.
- Negative regression: before the Night, the report shows `creditSettled: false` and the same prospective credit.

## SL-5 (Low) - Nitrate settlement is owned by strip-trial Night code

- Evidence class: source-verified.
- File/symbol: `src/farmbench/engine/strip-trials.ts#settleStripTrialsNight` (`:328-332`); scheduled at `src/farmbench/engine/finance-system.ts:201`.
- Why: `settleSoilTestNitrateCredits` is called as a side effect inside strip-trial settlement, so its execution depends on an unrelated system's plumbing and ordering.
- Exact fix: call `settleSoilTestNitrateCredits` directly from the Night chain in `finance-system.ts` before `settleStripTrialsNight`, and remove it from `strip-trials.ts`.
- Positive regression: settlement runs identically and strip-trial code no longer imports soil-test.
- Negative regression: disabling strip trials does not change nitrate settlement.
