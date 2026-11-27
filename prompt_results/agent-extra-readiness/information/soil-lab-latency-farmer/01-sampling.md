# Stage 1 — Sampling

## Question

Does `soil_test` charge the composite cost and record sampling conditions that the agent can vary?

## Intended contract (docs)

`lat.md/precision-agronomy.md#Soil testing:15-17` states that soil tests have composite costs, sampling-condition uncertainty, turnaround, and nitrate credits; `SOIL_TEST_COST_CENTS_PER_COMPOSITE`, `SOIL_TEST_SAMPLE_DEPTH_CM`, `SOIL_TEST_CORES_PER_COMPOSITE`, `assessSoilTestSamplingConditions`, and `createSoilTestRecord` are named as the implementation. `lat.md/information-programs.md#Information dating:41-43` says information artifacts carry their own date arithmetic.

## What works

- The tool is exposed and reachable through the dispatcher (`P1`: `soil_test registered=true`; `invokeTool(session,'soil_test',…)` → `ok:true, code:'OK'`).
- The composite cost is real: `createSoilTestRecord` sets `costCents = compositeCount × 1,500` (`src/farmbench/engine/soil-test.ts#createSoilTestRecord:409`), and the handler posts a balanced ledger entry (`professional_fees` debit / `cash` credit, `field-work.ts:769-785`) and decrements `finance.cashCents` (`:807-810`). `P1`: F-001 (40 acres) → 3 composites → `costCents:3000`, cash 10,000,000 → 9,997,000.
- Conditions *are* recorded on the persisted record: `samplingConditions`, `warnings`, `invalidatedAnalytes`, `uncertaintyMultiplier` (`soil-test.ts:360-366, 412-417`), and `get_soil_report` echoes them (`observe.ts:866-875`).
- `precision_grid` mode is reachable and real: `P2` produced 16 composites, 3 management zones, and P/K prescriptions via `precisionGridPrescription` (`field-work.ts:1317-1365`).

## What is broken or missing for an AI agent

- **Conditions are not agent-supplied.** The `soil_test` handler reads only `fieldId`, `zoneId`, and `samplingMode` (`field-work.ts:682-758`); it never reads a `samplingConditions` argument. `P2`: passing `samplingConditions:{daysSinceFertilizerApplication:3, precipitationPastSevenDaysMm:120, precipitationHistoryDays:7, waterContentFraction:0.95, saturationFraction:0.5}` returned `warnings:[]`, `uncertaintyMultiplier:1`, and the report still showed state-derived conditions.
- **Conditions come from world state, not scouting.** `soilTestSamplingConditions` (`field-work.ts:1458-1527`) derives precipitation from `weatherForRunDay`, fertilizer age from completed `fertilize` work orders, manure age from compliance records, and water from `soil.waterMm/1000` vs `soil.saturation`. `scout_field_visit` (`info-economy.ts#…:522-626`) writes a scouting record and a field observation but nothing in that derivation reads it. `P2`: with and without nutrient+moisture scouting, the stored conditions, credit, and analytes were byte-identical.
- **Waterlogging threshold is a unit mismatch.** The helper derives `waterContentFraction = soil.waterMm / 1_000` (metres of water) but compares it to dimensionless `saturationFraction` (`soil-test.ts:268-281`). `P2` at seed 1: `waterMm 140 → 0.14` vs `0.9 × saturation 0.463 = 0.4167`; the warning cannot fire from state-derived conditions at this field.

## Fix

1. Accept an optional `samplingConditions` argument on `soil_test` and validate it through `assessSoilTestSamplingConditions` before calling `createSoilTestRecord`, so an agent can declare recent fertilizer/manure, waterlogging, or heavy rain.
2. Make `scout_field_visit` with `focus:'nutrient'|'moisture'` write a bounded, dated sampling-condition observation on the field, and have `soilTestSamplingConditions` merge that observation with the state-derived values (agent-declared values take precedence, with provenance recorded).
3. Normalise the water content to volumetric water content over the 15 cm sample depth (divide `waterMm` by 150, not 1000) before comparing with `saturationFraction`, and add a seed-1 regression test that a wet field raises the `waterlogging` warning.

## Evidence citations

`src/farmbench/engine/soil-test.ts#SOIL_TEST_COST_CENTS_PER_COMPOSITE:11`, `#createSoilTestRecord:335,409`, `#assessSoilTestSamplingConditions:246-297`; `src/farmbench/tools/registry/field-work.ts#soil_test:675-868`, `#soilTestSamplingConditions:1458-1527`; `src/farmbench/tools/registry/info-economy.ts#scout_field_visit:522-626`; `src/farmbench/tools/registry/observe.ts:866-875`; `P1`, `P2` probe fields `costCents`, `cashDelta`, `samplingConditions`, `warnings`, `waterlogThreshold`.
