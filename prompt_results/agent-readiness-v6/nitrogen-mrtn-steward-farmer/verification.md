# Verification

Documents and symbols consulted for the nitrogen-MRTN persona.

**Audit frame:** seed: not probed (source-only) · rulesetId: `standard` (root README default) · opening scenario id: not probed · horizon: 365 days

## Evidence classes used

- **source-verified** — derived by direct reads of current `src/` files in this snapshot.

- **committed-artifact** — root README/CHANGELOG or published reference files; dated evidence only.

- **historical** — earlier audit folders, consulted only as leads after source analysis.

- **runtime-probed** — none; no probe was authorized or performed.

## Design documents read

- `lat.md/crops.md`
- `lat.md/crop-operations.md`
- `lat.md/nutrient-herd-detail.md`
- `lat.md/precision-agronomy.md`
- `lat.md/environmental-systems.md`
- `lat.md/weather.md`
- `lat.md/scheduler.md`
- `lat.md/tool-catalog.md`
- `lat.md/tool-plumbing.md`
- `lat.md/tool-domains.md`
- `lat.md/tools.md`
- `lat.md/navigation.md`
- `lat.md/agent-readiness.md`
- `lat.md/remediation-state.md`
- `lat.md/code-quality-improvements.md`
- root `README.md`, root `CHANGELOG.md`

## Source files read / symbol-traced

- `tools/registry/observe.ts`
- `tools/registry/observability.ts`
- `tools/registry/field-work.ts`
- `tools/registry/inputs.ts`
- `tools/registry/manure.ts`
- `tools/registry-work-orders.ts`
- `tools/input-schema-fallbacks.ts`
- `tools/registry.ts`
- `runner/tool-validation.ts`
- `runner/dispatcher.ts`
- `engine/nutrient-recommendations.ts`
- `engine/nutrient-timing.ts`
- `engine/nutrient-demand.ts`
- `engine/fertilizer.ts`
- `engine/soil.ts`
- `engine/soil-test.ts`
- `engine/crop-nutrients.ts`
- `engine/crop-completion.ts`
- `engine/crop-operations.ts`
- `engine/manure-application.ts`
- `engine/observe.ts`
- `engine/state/invariants.ts`
- `engine/scoring.ts`

## Checks performed

- All 47 prompt §4 symbol/file pairs exist.
- Caller search: authoritativeCreditedNRecommendation→registry-work-orders.ts:1113; fallAnhydrousAllowed/wetSpringRetention→nutrient-recommendations.ts:349/356; splitNitrogenEfficacy→crop-operations.ts:248; cropUptakeShapes→crop-nutrients.ts:196; cumulativeBetaUptake/betaUptakePeak→nutrient-demand.ts:678/748; fertilizerNutrientApplication→crop-operations.ts:259; soilTestNitrateCredit→field-work.ts:781/observe.ts:728; settleCropNutrientsAtHarvest→crop-completion.ts:1349/1667; manure helpers→registry/manure.ts:400/575.
- Confirmed `nitrateCreditDecay` (nutrient-timing.ts:126), `SOYBEAN_NITROGEN_CREDIT_BAND` (:177) and `ALFALFA_NITROGEN_CREDIT_BANDS` (:214) have no production callers.
- Compared `get_corn_mrtn_n_rate_band` read (observe.ts:676, raw band) with the order builder at registry-work-orders.ts:1113 (credited rate).

## Limits and unresolved checks

- No runtime probe of inventory reservation, timing revalidation on activation, or terminal nutrient mass balance.
- No persona-specific 365-day profitable path demonstrated.
