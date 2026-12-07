# Stage 1 - Sampling

Does `soil_test` charge the composite cost and record sampling conditions?

**Verdict: Fully functional, with a documented input limitation.**

## Evidence matrix

| Gate | Result | Evidence |
|---|---|---|
| Exposed | yes | `soil_test` at `src/farmbench/tools/registry/field-work.ts:1014` |
| Reachable | yes | registered `field_work` tool, `phase: '*'` |
| Executed | yes | handler validates field, mode, conditions, funds |
| Effective | yes | ledger debit + cash credit for `test.costCents` (`field-work.ts:1218-1234`, `:1258-1262`) |
| Observable | yes | `costCents`, `compositeCount`, `samplingConditionsSource: 'field_state'` (`field-work.ts:1319-1333`) |
| Settled/durable | yes | test appended to `field.soilTests` (`field-work.ts:1288`) |
| Repeatable | yes | cost = composites x 1,500 cents (`src/farmbench/engine/soil-test.ts:427`) |

## Trace

- Cost: `compositeCount * SOIL_TEST_COST_CENTS_PER_COMPOSITE` (`soil-test.ts:427`); composite count is `max(1, ceil(acres/20))` or `/2.5` for grid (`soil-test.ts:227-246`).
- Ledger: `professional_fees` debit / `cash` credit (`field-work.ts:1218-1234`).
- Sampling conditions: caller `samplingConditions` is validated (`field-work.ts:1108-1123`) but the handler uses `soilTestSamplingConditions(state, field.id, field.soil, seed)` (`field-work.ts:1124-1129`) and echoes `ignoredArgs: ['samplingConditions']` (`:1330-1332`).
- Derived conditions: fertilizer/manure application age, water content/saturation, 7-day precipitation (`src/farmbench/tools/registry/field-work-advisory.ts:291-359`).
- Docs: `lat.md/precision-agronomy.md:27` states the tool validates but ignores caller conditions.
- Evidence class: source-verified.

## What works

Composite pricing, cash charge, sampling record and derived conditions are real state writes. Bad conditions fail closed via `assessSoilTestSamplingConditions` (`soil-test.ts:258-315`).
