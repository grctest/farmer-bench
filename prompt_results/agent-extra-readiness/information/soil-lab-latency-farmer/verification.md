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
