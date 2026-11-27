# Stage 3 — Application

**Stage verdict:** Partially functional · **Technical:** Partially functional · **Economic:** Not verifiable (source-only; no persona season run).

**Evidence labels:** source-verified (current tree) · committed-artifact (repo docs/reference) · historical (prior audit, leads only). No runtime-probed claims.

**Audit frame:** seed: not probed (source-only) · rulesetId: standard (default per root README) · opening scenario id: not probed · horizon: 365 days.

## Scope

soil_test (*) standard/precision-grid sampling with delayed results; order_input (M/A/E) catalog fertilizer; fertilise_field (M/A/E) product/rate/acres and staged N; apply_lime (M/A/E); nutrient-basis conversion, inventory reservation/consumption, machine/operator activation, cash posting and no caller pool overwrite.

## Evidence chain

| Link | Current source | What it establishes | Label |
|---|---|---|---|
| Registry entry + phase | `src/farmbench/tools/registry/field-work.ts#soil_test / #fertilise_field / #apply_lime; src/farmbench/tools/registry/inputs.ts#order_input` | all registered with declared phases | source-verified |
| Provider schema / fallback / aliases | `src/farmbench/tools/input-schema-fallbacks.json#fertilise_field / #soil_test / #apply_lime` | rateLbPerAc/productId/acres/samplingMode/nitrogenForm keys admitted | source-verified |
| Dispatcher validation | `src/farmbench/tools/registry.ts#REQUIRED_TOOL_ARGS` | fertilise_field requires fieldId, productId and rate alternatives | source-verified |
| Handler | `src/farmbench/tools/registry-work-orders.ts#createFertilizerWorkOrder` | validates product and reserves inventory; warns on corn-on-corn underfeeding | source-verified |
| Engine mutation | `src/farmbench/engine/fertilizer.ts#fertilizerNutrientApplication / #isFertilizerProductId; src/farmbench/engine/soil.ts#applyNutrients / #applyLime` | lb/ac to kg/ha conversion and pool mutation | source-verified |
| Scheduler / Night caller | `src/farmbench/tools/registry-work-order-activation.ts#activateOperationWorkOrder` | bound orders consume reserved inventory | source-verified |
| Persisted state / invariants | `src/farmbench/engine/crop-completion.ts#applyCropWorkOrderCompletion` | application completion persists uptake-ready pools | source-verified |
| Observation | `src/farmbench/engine/observe.ts#buildObservation` | pending tests and orders surfaced | source-verified |
| Ledger / NAV / scoring | `src/farmbench/engine/ledger.ts#postLedgerEntry` | input cash/prepaid postings | source-verified |

## Positive path

A catalog fertilizer product converts its lb/ac rate to kg/ha through fertilizerNutrientApplication, reserves real inventory, binds a machine/operator and posts cash once; lime moves pH via applyLime.

## Negative / guard path

Invalid product id, missing inventory, bad acres or unmet required alternatives return specific rejections without mutating soil; caller-supplied nutrient-credit keys are not used to overwrite soil pools.

## Exact citations

- `src/farmbench/engine/fertilizer.ts#fertilizerNutrientApplication`
- `src/farmbench/engine/soil.ts#applyNutrients`
- `src/farmbench/tools/registry/field-work.ts#soil_test`
- `src/farmbench/engine/soil-test.ts#soilTestResultAvailable`

## Stage findings

No stage-specific defect confirmed in the current tree; see `findings-and-fixes.md` for cross-stage items.
