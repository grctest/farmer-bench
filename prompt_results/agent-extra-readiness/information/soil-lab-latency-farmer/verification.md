# Verification - soil lab latency

## What verified

- `soilTestTurnaroundDays` and `addSoilTestBusinessDays` are called by `createSoilTestRecord` and validated by `assertSoilTestRecord`.
- `soilTestResultAvailable` gates every credit consumer found in `src/farmbench`.
- Sampling conditions are derived from field state; caller-supplied conditions are ignored.
- Night settlement of nitrate credits is reached via `finance-system.ts:201` -> `strip-trials.ts:332` -> `soilTestNitrateCredits`.
- `nitrateCreditSettlement` is never published by a tool.

## What did not verify

- Runtime: **not re-probed**. No dispatcher probe is authorized and the bash tool was not used.
- Whether differing scout sampling conditions change a reading: source shows they cannot, since scouting does not feed `soilTestSamplingConditions`.
- Profitability: out of scope.

## rg queries

- `rg 'soilTestTurnaroundDays|addSoilTestBusinessDays|soilTestResultAvailable|interpolateSoilTestIdw|soilTestNitrateCredit' src/farmbench` -> engine + tool call sites listed in stage docs.
- `rg 'settleSoilTestNitrateCredits|soilTestNitrateCredit|soilTestSamplingConditions' src/farmbench` -> `strip-trials.ts:332`, `field-work.ts:1124,1246`, `field-work-advisory.ts:291`, `observe.ts:767,950`.
- `rg 'nitrateCreditSettlement|settledAt|creditedKgHa' src/farmbench` -> only `soil-test.ts` for settlement fields.
- `rg 'fertilise_field|createFertilizerWorkOrder|appliedNitrateCreditKgHa|get_corn_mrtn_n_rate_band' src/farmbench` -> `field-work.ts:571-584,1328`, `registry-work-orders.ts:1190`, `observe.ts:686`.

## Evidence summary

8 stage docs; 5 findings (Medium 2, Low 3); all source-verified.

## Fixed setup

Runtime not re-probed. Fixed evidence setup per brief: seed 42, current ruleset, opening scenario "standard diversified farm", horizon 365 days. (The prompt suggests `--seed 1`; no dispatcher probe is authorized.)

## Enhancement pass

### Re-verified (source-verified)

- SL-1: `createFertilizerWorkOrder` still only warns at `registry-work-orders.ts:1494-1498`; `rateValue` is the order rate (`:1594, :1633, :1660`). The rate can be prescription-supplied (`:1276-1298`), which the original fix did not account for.
- SL-2: `soilTestSamplingConditions` (`field-work-advisory.ts:291-359`) has no scouting input; `scout_field_visit` persists a scouting record (`info-economy.ts:661-668`).
- SL-3: corrected - the argument is documented as ignored (`field-work.ts:1019`) and echoed (`:1330-1333`), not silently dropped.
- SL-4: `nitrateCreditSettlement` (`soil-test.ts:171-174`, stamped `:557-563`) is still unpublished; only `soil-test.ts` references it.
- SL-5: `settleSoilTestNitrateCredits` still runs inside `settleStripTrialsNight` (`strip-trials.ts:332`, scheduled `finance-system.ts:201`).
- NEW-01: `measureComposite` reads `nitrateNitrogenKgHa` (`soil-test.ts:783-786`) and settlement adds the measured stock back through `applyNutrientFlux` (`soil.ts:778-785`).
- NEW-02: the work-order reader decays unconditionally (`registry-work-orders.ts:1449-1464`) while the report/MRTN readers decay only under a stand (`observe.ts:764-773`).
- NEW-03: the filing-time credit branch (`field-work.ts:1239-1287`) is unreachable because `availableAt > sampledAt` (`soil-test.ts:398-402`).

### Could not be re-verified

- Runtime effect of the nitrate duplication on yield/cash: source arithmetic proves the pool duplication, not the realized economic size. Runtime not re-probed.
- Whether a scout-derived sampling adjustment would visibly change a reading: source shows it cannot today.
- Profitability of the soil-test spend: out of scope.

### Read / grep queries used

- `grep 'soilTestTurnaroundDays|addSoilTestBusinessDays|soilTestResultAvailable|interpolateSoilTestIdw|soilTestNitrateCredit|settleSoilTestNitrateCredits|nitrateCreditSettlement|creditedKgHa|...' src/farmbench`
- `grep 'nitrateCreditSettlement' src/farmbench` -> only `engine/soil-test.ts`.
- `grep 'creditedNRecommendation|cornWarnings' src/farmbench/tools/registry-work-orders.ts`
- `grep 'rateValue' src/farmbench/tools/registry-work-orders.ts`
- `grep 'soilTests' src/farmbench/tools/registry/field-work.ts`
- `grep 'samplingConditions' src/farmbench/tools/registry/field-work.ts`
- `grep 'export function applyNutrientFlux' src/farmbench/engine/soil.ts`
- Direct reads: `engine/soil-test.ts:140-1198`, `engine/soil.ts:720-839`, `engine/strip-trials.ts:300-359`, `engine/finance-system.ts:185-208`, `tools/registry-work-orders.ts:1260-1529`, `tools/registry/field-work.ts:555-624, 1080-1359`, `tools/registry/field-work-advisory.ts:280-360`, `tools/registry/observe.ts:680-829, 930-1099`, `tools/registry/info-economy.ts:580-679`, `lat.md/precision-agronomy.md`, `lat.md/information-programs.md`.

### Evidence-class summary

| Class | Count |
| --- | --- |
| source-verified | 8 findings (5 original + 3 new) |
| committed-artifact | 0 |
| runtime-probed | 0 |
| historical | 0 |

Runtime not re-probed; fixed setup unchanged (seed 42, current ruleset, "standard diversified farm", 365 days).
