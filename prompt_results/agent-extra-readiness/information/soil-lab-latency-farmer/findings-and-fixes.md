# Findings and fixes - soil lab latency

Counts: Critical 0, High 0, Medium 2, Low 3 (original) -> High 1, Medium 2, Low 5 (enhanced; see Enhancement pass summary).

## SL-1 (Medium) - Nitrate credit never changes the applied N rate

- Evidence class: source-verified.
- File/symbol: `src/farmbench/tools/registry-work-orders.ts#createFertilizerWorkOrder` (`:1440-1498`); readout at `src/farmbench/tools/registry/observe.ts:686-819`.
- Why: the credit feeds `authoritativeCreditedNRecommendation` and the MRTN band, but the work order only appends a `corn_underfed` warning when the caller's rate is below it. The applied rate is unchanged.
- Exact fix: in `createFertilizerWorkOrder`, after computing `creditedNRecommendation`, either default the N rate to the credited recommendation when the caller omits `rate_lb_ac`, or reject a rate below the credited rate with a `RATE_BELOW_CREDITED_N` result code (opt-in `allowOverApplication: true` to bypass). Keep the warning for compatibility.
- Positive regression: with a completed nitrate test, `fertilise_field` with no rate applies the credited rate; a below-credit rate is refused.
- Negative regression: without a test, the legacy default rate and no warning are unchanged.
- Re-verified: `registry-work-orders.ts:1494-1498` still only pushes `corn_underfed`; `rateValue` is the order rate at `:1594, :1633, :1660` (source-verified).
- Improved fix: keep the warning and reject `rateValue < recommendation.rateLbNPerAcre` with `RATE_BELOW_CREDITED_N` unless `allowOverApplication: true`. Do not implement the "default when rate omitted" branch blindly: `rate_lb_ac` is optional today only because a planned zone prescription can supply `rateValue` (`registry-work-orders.ts:1276-1298`), so defaulting to the credited recommendation would silently override a VRA prescription. Extra regressions: (positive) a caller rate below the credit is refused without the opt-in and accepted with it; (negative) a prescription-supplied rate is still honoured unchanged, and a run with no completed test is byte-identical.

## SL-2 (Low) - `scout_field_visit` cannot vary soil sampling conditions

- Evidence class: source-verified.
- File/symbol: `src/farmbench/tools/registry/field-work-advisory.ts#soilTestSamplingConditions` (`:291-359`); `scout_field_visit` at `src/farmbench/tools/registry/info-economy.ts:592-668`.
- Why: conditions come only from fertilizer/manure work-order history, `soil.waterMm`/`saturation`, and weather. A scout visit writes scouting history and never touches those inputs, so the prompt persona's lever is inert.
- Exact fix: either document in `soil_test`'s description that scouting cannot affect sampling reliability, or let a scouting record's moisture/nutrient observation feed a bounded adjustment in `soilTestSamplingConditions`.
- Positive regression: a moisture scout on a waterlogged field visibly changes the derived `waterFilledPoreSpace` warning in a subsequent `soil_test`.
- Negative regression: a scout on a dry field leaves conditions identical.
- Re-verified: `soilTestSamplingConditions` still reads only completed fertilizer work orders, manure records, `soil.waterMm`/`saturation` and 7-day weather (`field-work-advisory.ts:291-359`); `scout_field_visit` persists a scouting record via `createScoutingRecord` (`info-economy.ts:661-668`) and no scouting input reaches the helper (source-verified).
- Fix note: the second option (scouting feeds a bounded adjustment) is the one that makes the persona lever live; keep the adjustment bounded and label it advisory, because scouting observations are noisy by design (`scoutingObservation`).

## SL-3 (Low) - Caller `samplingConditions` are validated then silently unused

- Evidence class: source-verified.
- File/symbol: `src/farmbench/tools/registry/field-work.ts:1108-1132`.
- Why: the handler validates the argument and then ignores it, returning `ignoredArgs: ['samplingConditions']` only after the fact. An agent can spend effort shaping an argument that has no effect.
- Exact fix: reject the argument with `VALIDATION_ERROR` (documented) instead of accepting and ignoring it, or remove it from the schema; keep the `samplingConditionsSource: 'field_state'` field.
- Positive regression: passing `samplingConditions` returns a clear rejection naming `field_state` as the source.
- Negative regression: omitting the argument behaves exactly as today.
- **Corrected:** the argument is not silently ignored. `soil_test`'s description says supplied conditions are ignored and echoed (`field-work.ts:1019`), and the result returns `ignoredArgs: ['samplingConditions']` with `samplingConditionsSource: 'field_state'` (`:1330-1333`). The remaining defect is that the schema still accepts an argument that can never change the test, so an agent can still spend effort shaping it.
- Re-verified: validation at `field-work.ts:1108-1123`; state-derived conditions replace it at `:1124-1129` (source-verified).

## SL-4 (Medium) - Nitrate credit settlement is not observable

- Evidence class: source-verified.
- File/symbol: `src/farmbench/engine/soil-test.ts#SoilTestRecord.nitrateCreditSettlement` (`:171-174`, `:557-563`); `get_soil_report` at `src/farmbench/tools/registry/observe.ts:943-1071`.
- Why: Night stamps `creditedKgHa` and `settledAt`, but no tool surfaces them (`rg 'nitrateCreditSettlement' src/farmbench` hits only `soil-test.ts`). `get_soil_report` still reports the prospective `nitrateCredit`, so an agent cannot tell pending from settled.
- Exact fix: in `get_soil_report`, include `nitrateCreditSettlement` (and a `creditSettled: boolean`) next to the `nitrateCredit` block at `observe.ts:1038-1058`.
- Positive regression: after one Night past `availableAt`, the report shows `creditSettled: true` with `settledAt` and the applied kg/ha.
- Negative regression: before the Night, the report shows `creditSettled: false` and the same prospective credit.
- Re-verified: `nitrateCreditSettlement` is stamped at `soil-test.ts:557-563` and the only references in `src/farmbench` are `soil-test.ts:171, 540, 559, 653`; `get_soil_report` publishes the prospective `nitrateCredit` block at `observe.ts:1038-1058` (source-verified).

## SL-5 (Low) - Nitrate settlement is owned by strip-trial Night code

- Evidence class: source-verified.
- File/symbol: `src/farmbench/engine/strip-trials.ts#settleStripTrialsNight` (`:328-332`); scheduled at `src/farmbench/engine/finance-system.ts:201`.
- Why: `settleSoilTestNitrateCredits` is called as a side effect inside strip-trial settlement, so its execution depends on an unrelated system's plumbing and ordering.
- Exact fix: call `settleSoilTestNitrateCredits` directly from the Night chain in `finance-system.ts` before `settleStripTrialsNight`, and remove it from `strip-trials.ts`.
- Positive regression: settlement runs identically and strip-trial code no longer imports soil-test.
- Negative regression: disabling strip trials does not change nitrate settlement.
- Re-verified: `settleStripTrialsNight` calls `settleSoilTestNitrateCredits` at `strip-trials.ts:332`, scheduled from `finance-system.ts:201` (source-verified).
- Fix note: when moving the call, keep it on the same Night ordering (before strip-trial settlement) and add an assertion that one Night settles a record at most once.

## New findings (enhancement pass)

## NEW-01 (High) - Nitrate settlement re-adds the nitrate stock it just measured, duplicating the pool

- Evidence class: source-verified.
- File/symbol: `src/farmbench/engine/soil-test.ts#measureComposite` (`:783-786`), `#settleSoilTestNitrateCredits` (`:527-569`); `src/farmbench/engine/soil.ts#applyNutrientFlux` (`:747-788`).
- Why: `measureComposite` reads `soil.nitrateNitrogenKgHa`. Settlement then calls `applyNutrientFlux(soil, { applied: { nitrogenKgHa: credit.creditedKgHa } })`, and `applyNutrientFlux` adds applied nitrogen to `nitrogenKgHa` and to `nitrateNitrogenKgHa` (`soil.ts:778-785`). One 1-3-day-old available test is credited at roughly its full measured stock (freshness 0.93-1.0 under a stand, 1 when fallow), so a single settlement roughly doubles the nitrate pool it sampled. Each record is stamped independently (`:540`) with no per-field cap and no pending-test check in `soil_test` (`field-work.ts:1130` builds the id from a count and appends at `:1288`), so filing another test measures the enlarged pool and adds it again - the duplication compounds geometrically with test count.
- Exact fix: make the credit a decision input rather than a soil injection - use the measured nitrate only to reduce the recommended/applied N (as the MRTN band already does) and do not add it back to `nitrateNitrogenKgHa`; or, if a one-time availability release is intended, capture the pre-settlement pool once per field and credit only the measured-minus-baseline delta.
- Positive regression: a field with 40 kg/ha nitrate, sampled and settled one Night, still reads ~40 kg/ha nitrate and its MRTN band drops by the credit.
- Negative regression: two tests filed on the same field in one week leave `nitrateNitrogenKgHa` at the single-test baseline, and a field with no tests is bit-identical.

## NEW-02 (Low) - Nitrate-credit freshness has two authorities

- Evidence class: source-verified.
- File/symbol: `src/farmbench/engine/soil-test.ts#soilTestNitrateCredit` (`:514-517`); `src/farmbench/tools/registry-work-orders.ts#createFertilizerWorkOrder` (`:1449-1464`); `src/farmbench/tools/registry/observe.ts#observeToolEntries` (`:764-773`).
- Why: the work-order path passes `activeGrowingConditions: false` and then applies `nitrateCreditDecay(..., ageDays, halfLifeDays)` unconditionally, while `get_soil_report` and `get_corn_mrtn_n_rate_band` pass `field.cropStand !== undefined` and therefore skip the half-life on a fallow field. The same test yields different lb-N credits in different outlets, so the `corn_underfed` warning threshold differs from the credit the agent reads.
- Exact fix: one shared `soilTestCreditLbNPerAcre(record, clock, fieldState)` used by all three readers, with the active-growth rule implemented once.
- Positive regression: on a fallow field the same test gives the identical lb-N credit in `get_soil_report`, the MRTN band and the fertilizer warning.
- Negative regression: with a standing crop all three decay identically; no-test behaviour is unchanged.

## NEW-03 (Low) - `soil_test` has an unreachable filing-time credit application that would bypass the settlement stamp

- Evidence class: source-verified.
- File/symbol: `src/farmbench/tools/registry/field-work.ts:1239-1287`.
- Why: `resultsAvailable` is always false for a freshly created test because `availableAt` is at least one business day after `sampledAt` (`soil-test.ts:398-402`, `:326-350`). If it ever became true (zero-day turnaround, or a test created with a stale clock), the handler would add `creditedKgHa` to field soil without writing `nitrateCreditSettlement`, so Night would add it a second time (`soil-test.ts:527-569`). The response field `appliedNitrateCreditKgHa` is meanwhile always 0 today, implying an application that never happens.
- Exact fix: delete the filing-time soil mutation (keep the field report-only), or route it through the same stamped settlement function so the record cannot be paid twice.
- Positive regression: `soil_test` never changes `field.soil.nitrateNitrogenKgHa` on its own.
- Negative regression: after Night settlement the record is stamped exactly once and `get_soil_report` shows the settled value.

## Enhancement pass summary

| ID | Severity | Disposition |
|---|---|---|
| SL-1 | Medium | Confirmed; fix improved (prescription-rate collision) |
| SL-2 | Low | Confirmed |
| SL-3 | Low | Corrected (documented/echoed, not silent) |
| SL-4 | Medium | Confirmed |
| SL-5 | Low | Confirmed |
| NEW-01 | High | New (nitrate pool duplication) |
| NEW-02 | Low | New (freshness authority split) |
| NEW-03 | Low | New (unreachable filing-time settlement) |

Counts: confirmed 4, corrected 1, invalidated 0, new 3. All source-verified; runtime not re-probed.

<!-- implementation-progress:start -->
## Implementation progress (updated)

Related fixes have been implemented in source since this report was written:

- `FIX-SOILTEST-ENVELOPE` - Malformed soil-test conditions and missing seed return envelopes, not throws. Source: `tools/registry/field-work.ts`. Test: `tests/unit/tools/enh-handler-envelopes.test.ts`.
- `FIX-NITRATE` - Soil-test nitrate tops the pool up to the measured stock (no double count). Source: `engine/soil-test.ts`. Test: `tests/unit/engine/enh-nitrate-credit.test.ts`.

Re-verify scope before re-reporting. If the specific finding is closed, mark it closed;
if a residual gap remains, narrow the finding to that gap. Full register:
`prompt_results/_synthesis/06-implementation-register.md`.
<!-- implementation-progress:end -->

<!-- closure-pass:start -->
## Closure pass

| Finding | Severity | Disposition | Evidence / canonical |
| --- | --- | --- | --- |
| SL-1 | Medium | BY-DESIGN `lat.md/precision-agronomy.md:25` | The work order warns but does not override the requested N rate; `lat.md/precision-agronomy.md:25` documents this and the agent's responsibility. Current code still only pushes `corn_underfed` (`src/farmbench/tools/registry-work-orders.ts:1494-1498`). |
| SL-2 | Low | OPEN | `soilTestSamplingConditions` still reads only work-order/manure history, soil water and weather (`src/farmbench/tools/registry/field-work-advisory.ts:291-359`); `scout_field_visit` persists a scouting record (`src/farmbench/tools/registry/info-economy.ts:661-668`) that never reaches it. |
| SL-3 | Low | BY-DESIGN `src/farmbench/tools/registry/field-work.ts:1036` | Supplied conditions are explicitly documented as ignored and echoed (`field-work.ts:1036`) and returned as `ignoredArgs: ['samplingConditions']` with `samplingConditionsSource: 'field_state'` (`:1352-1355`); also `lat.md/precision-agronomy.md:27`. (FIX-SOILTEST-ENVELOPE covers malformed conditions only.) |
| SL-4 | Medium | OPEN | `nitrateCreditSettlement` is stamped (`src/farmbench/engine/soil-test.ts:564-569`) but no tool publishes it; `get_soil_report` still shows only the prospective `nitrateCredit` block (`src/farmbench/tools/registry/observe.ts:1038-1058`). |
| SL-5 | Low | OPEN | `settleSoilTestNitrateCredits` still runs inside strip-trial settlement (`src/farmbench/engine/strip-trials.ts:332`, scheduled from `src/farmbench/engine/finance-system.ts:201`). |
| NEW-01 | High | FIXED FIX-NITRATE | Settlement now tops the pool up to the measured stock (`appliedKgHa = min(credit, measured - current)` at `src/farmbench/engine/soil-test.ts:551-562`); regression covered by `tests/unit/engine/enh-nitrate-credit.test.ts` (no re-add, bounded pool, two tests settle once). |
| NEW-02 | Low | OPEN | Work-order reader still passes `activeGrowingConditions: false` and decays unconditionally (`src/farmbench/tools/registry-work-orders.ts:1449-1464`), while the report/MRTN readers pass `field.cropStand !== undefined` (`src/farmbench/tools/registry/observe.ts:764-773`). |
| NEW-03 | Low | OPEN | The filing-time branch still applies `creditedKgHa` to soil when `resultsAvailable` (`src/farmbench/tools/registry/field-work.ts:1264-1276, 1302-1309`) without writing `nitrateCreditSettlement`; unreachable today but the mutation can be deleted now. |
<!-- closure-pass:end -->
