# Stage 1 — Sampling

Question: does `soil_test` charge the composite cost and record sampling conditions?

## Documented contract

`lat.md/precision-agronomy.md#Soil testing` promises a 1,500¢ per-composite charge, `max(1, ceil(acres/20))` composites in standard mode (`/2.5` for `precision_grid`), 15 cores (7 for grid) at 15 cm, and condition assessment by `assessSoilTestSamplingConditions`. The same doc states that the tool "validates but ignores caller-supplied `samplingConditions`" and derives them from farm state through `field-work-advisory.ts#soilTestSamplingConditions`.

## Live caller chain

`soil_test` is registered in `src/farmbench/tools/registry/field-work.ts#fieldWorkToolEntries` (order 18, `name: 'soil_test'`, lines 1030–1377) and spread into `TOOL_REGISTRY` via `src/farmbench/tools/registry.ts` line 153 (uniqueness asserted at lines 907–917). Its `invoke`:

1. Validates `fieldId`, `zoneId`, seed, `samplingMode` (lines 1068–1130).
2. Parses but discards caller `samplingConditions` (lines 1131–1147; echoed as `ignoredArgs: ['samplingConditions']` at line 1356).
3. Derives conditions from state: `soilTestSamplingConditions(state, field.id, field.soil, context.seed)` (lines 1148–1153), implemented at `src/farmbench/tools/registry/field-work-advisory.ts#soilTestSamplingConditions` (lines 291–360).
4. Calls `createSoilTestRecord` (`src/farmbench/engine/soil-test.ts`, lines 353–437) with field acres, soil, clock, seed, mode and derived conditions.
5. Checks cash (lines 1232–1242), posts a `Soil testing` ledger entry debiting `professional_fees` and crediting `cash` (lines 1243–1259), and deducts `test.costCents` from `finance.cashCents` (lines 1283–1286).
6. Persists `soilTests: [...existing, test]` on the field (line 1313) and returns `costCents`, `compositeCount`, `warnings`, `invalidatedAnalytes`, `uncertaintyMultiplier`, `availableAt`, `resultAvailable: false` (lines 1325–1373).

`createSoilTestRecord` sets `costCents = compositeCount * SOIL_TEST_COST_CENTS_PER_COMPOSITE` (soil-test.ts line 427; constant 1,500 at line 17), stores `samplingConditions`, `warnings`, `invalidatedAnalytes` and `uncertaintyMultiplier` (lines 428–435), and computes `uncertaintyMultiplier = warnings.length === 0 ? 1 : SOIL_TEST_CONDITION_UNCERTAINTY_MULTIPLIER` (lines 383–384).

## What works (source-verified)

- The composite cost is both checked and posted; it is not a notice-only result.
- Sampling conditions are recorded on the `SoilTestRecord`, derived from completed fertilizer work orders, manure application records, soil water/saturation and seven-day field weather (`field-work-advisory.ts` lines 318–359). A caller cannot attest good conditions.
- `assertSoilTestRecord` (soil-test.ts lines 654–775) validates `costCents === expectedCount * 1_500`, core counts, warning/condition consistency and composite metadata; it runs from `src/farmbench/engine/state/invariants.ts` line 693 on every state assertion (tick, dispatcher, persistence).

## What is broken or missing

- **F3 — heavy-rain invalidation skipped in the opening week.** `field-work-advisory.ts#soilTestSamplingConditions` sets `firstHistoryDay = Math.max(0, currentAbsoluteDay - 7)` (line 298) and returns `precipitationHistoryDays: currentAbsoluteDay - firstHistoryDay` (line 358). `assessSoilTestSamplingConditions` only applies the >50 mm check when `precipitationHistoryDays === 7` (soil-test.ts lines 301–313). On run days 1–7 the history length is 0–6, so heavy rain is silently summed but never invalidates nitrate.
- **F2 (partial) — the agent cannot choose sampling conditions.** The only accepted `samplingConditions` argument is ignored; `scout_field_visit` does not change any of the state inputs the derivation reads. See [04-noisy-reading.md](04-noisy-reading.md).

No runtime probe was run; all statements above are source-verified.
