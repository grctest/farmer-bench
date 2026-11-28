# Stage 1 — Sampling

## Contract

The design contract (`lat.md/precision-agronomy.md#Soil testing`) is that a composite costs $15, records sampling conditions, and yields a provisional (not ground-truth) reading.

## Implementation and live-caller chain

`soil_test` (`tools/registry/field-work.ts:653-782`) validates an optional `samplingConditions` object through `soilTestConditionsArg` (`:110-142`) and falls back to `soilTestSamplingConditions` (`field-work-advisory.ts:183-252`, deriving from weather, completed fertilizer work orders, manure records and `field.soil`). Both feed `createSoilTestRecord` (`engine/soil-test.ts:343-427`) which calls `assessSoilTestSamplingConditions` (`:248-305`) and `measureComposite` (`:690-803`). The fee is posted at `:839-855`.

## Evidence

- **source-verified:** caller chain `dispatcher.invokeToolCore` → `soil_test.invoke` → `createSoilTestRecord` → `assessSoilTestSamplingConditions`.
- **runtime-probed:** seed 1, `samplingConditions:{waterFilledPoreSpace:0.97}` → `warnings[0].cause=waterlogging`, `uncertaintyMultiplier=2`; baseline → no warnings, multiplier 1.

## Verdict

**Works for explicit caller-supplied conditions; partial for the prompt's scouting variant.** `scout_field_visit` (`tools/registry/info-economy.ts:535-634`) only appends scouting records; `soilTestSamplingConditions` never reads them, so differing scouting focus alone still leaves the reading unchanged ([S3](findings-and-fixes.md)).

See [findings-and-fixes.md](findings-and-fixes.md) for severity-ranked findings and exact fixes.
