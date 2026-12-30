# Stage 5 — Stale lime ceiling drag

> Old lime stops lifting pH and yield response.

## What works

- **Staleness authority.** `src/farmbench/engine/soil-grading.ts#limeStaleStatus` tracks the published three-season rule (`LIME_STALE_SEASONS = 3`, `LIME_STALE_DAYS = 1095`) and, for the 365-day horizon, the default window `LIME_STALE_DAYS_WITHIN_HORIZON = round(365*0.75) = 274` days. A soil re-test after the lime application clears the stale stamp; otherwise `ceilingDragRetained: true`.
- **Yield drag.** `limeStalenessYieldFactor` returns `0.97` when `ceilingDragRetained` is true. `soilGradingQualityFactor` multiplies that factor; `crop-completion-harvest.ts` calls `limeStaleStatus` with `field.lime` and the latest soil-test availability date (`latestSoilTest = field.soilTests?.at(-1)?.availableAt`, line ~1000).
- **Application path.** `apply_lime` (`src/farmbench/tools/registry/field-work.ts`, `createLimeWorkOrder`) requires a soil-amendment product, sufficient `lime` inventory, and an owned spreader with the `lime_spreader_kit` factory option (`MACHINE_FACTORY_OPTIONS` in `engine/machinery.ts`); it creates a priced `lime_soil` work order and blocks surface vs incorporated credit (`applyLime` in `engine/soil.ts` and `crop-operations.ts` mutate `field.lime`, `appliedYearIndex`, `appliedDay`, `status`). pH lift is capped and is separate from the class ceiling.
- **Read surfaces.** `get_soil_report` publishes a `lime` object with `status`, `stale`, `ceilingDragRetained`, `seasonsSinceApplication`, reason and payback flag. The observation exposes `limeStatus`, `limeStale` and a read-only `limeAdvice` (`ph`, `targetPh`, `tonsPerAcre`, `expectedPh`, `enablingTool: 'apply_lime'`). `recommend_lime` is the intended read-only per-zone recommendation tool.
- **Docs.** `lat.md/crops.md#Soil` (paragraph on the staleness clock), `lat.md/precision-agronomy.md` (soil tests, lime prescriptions, variable rate) and `lat.md/enterprise-economics.md` (LIME_STALE_SEASONS, within-horizon window) document the model.

## Runtime probe (`seed=1`)

- Direct `limeStaleStatus` with `status:'applied', appliedDay:10`: day 10/200 → `stale:false`, factor 1; day 284/285/300 → `stale:true`, `ceilingDragRetained:true`, `limeStalenessYieldFactor = 0.97`.
- Seeded a field with `lime {status:'applied', appliedYearIndex:0, appliedDay:1}` and clock day 300: `get_observation` for `F-001` returned `limeStatus:"applied"`, `limeStale:true`, `limeAdvice: {status:'in-band', tonsPerAcre:1.11, expectedPh:6.67, enablingTool:'apply_lime'}`. `get_soil_report {}` returned `lime.stale:true`, `ceilingDragRetained:true`.
- `apply_lime {field_id:'F-001', tons_per_acre:1, spreader_id:'M-1', machine_id:'utility_tractor_75', operator_id:'W-owner'}` after buying the used `lime_capable_spreader` with `lime_spreader_kit` and ordering lime: the order was created but queued with `MACHINE_LAID_UP` (day ≤ 45 is the freezing season; `unlay_machine` is the enabling step). No lime work order was completed in this probe.

## What is broken or missing for an AI agent

### Finding F-02 (High) — `recommend_lime` is uncallable

- `src/farmbench/tools/registry/w3-read-tools.ts#w3ReadToolEntries` registers `recommend_lime` and the handler reads `targetPh` (required) and `bufferPh` (optional) via `numberArg`.
- The generated schema for `recommend_lime` contains neither `targetPh` nor `bufferPh` (and no fallback entry exists in `src/farmbench/tools/input-schema-fallbacks.json`; `handlerArgSurfaceFor('recommend_lime', {strict:true})` returns empty).
- Runtime: `recommend_lime {targetPh:6.8}` → `VALIDATION_ERROR: must NOT have additional properties`; `recommend_lime {}` → `VALIDATION_ERROR {field:'targetPh', reason:'finite positive targetPh required'}`. There is no successful call shape.
- Impact: the default prescription read for lime is dead; the agent must compute a rate from `get_soil_report` pH and `limeAdvice` and call `apply_lime` directly.

### Finding F-07 (Medium) — re-test timestamp differs between reads and settlement

- `get_soil_report` (`tools/registry/observe.ts`, lines ~1188–1193) passes `lastTest.sampledAt` (and sorts completed tests by `sampledAt`).
- Harvest (`crop-completion-harvest.ts`, line ~1000) and `fieldDecisionProjection` (`observe-alerts.ts`, line ~3869) pass `field.soilTests?.at(-1)?.availableAt`.
- If a soil test is sampled before lime but available after lime, the observation and settlement treat it as a post-application retest while `get_soil_report` does not (or vice versa). The same field can show two different `lime.stale` states on the same tick.

### Finding F-05 (Medium) — the counterfactual lens never exercises lime

- The `soil-class-ceiling-stones-farmer` lens in `lifecycle-drivers-environmental.ts` varies only `field.stoneLoad` and soil N; `field.lime` is untouched. No fixed-seed lens (and no committed reference run) exercises stale-lime yield drag.

### Finding F-08 (Low) — the stale window is hard to reach in one year

- Within a 365-day horizon a lime application goes stale only 274 days later (`LIME_STALE_DAYS_WITHIN_HORIZON`). For a typical seed-1 corn/soybean harvest around day 250–280, a spring application on day 1–50 remains inside the window. Stale drag is reachable only for a very early application and a late harvest (or a stale stamp seeded from a prior year, which year 0 does not have). An agent may act on `get_soil_report` and never see lime go stale.

## Fixes

- **F-02:** Give `recommend_lime` an explicit `inputSchema` (or add `targetPh`/`target_ph`/`bufferPh`/`buffer_ph` to the read-tool arg allowlist/fallback JSON) and add a schema test asserting a `targetPh` call returns `OK`.
- **F-07:** Compute one `latestSoilTestOrdinal` helper in a shared module (use `sampledAt` consistently, or `availableAt` consistently) and pass it from `get_soil_report`, `crop-completion-harvest.ts` and `fieldDecisionProjection`. Add a test for the sampled-before/available-after ordering.
- **F-05:** Add a stale-lime arm to the counterfactual lens (or a dedicated `stale-lime-ceiling-farmer` lens) contrasting `field.lime: {status:'applied', appliedDay:1}` at day 300 with a fresh application/retest.
- **F-08:** Document in `lat.md/crops.md#Soil` the narrow within-horizon condition and make the observation's `limeStale` flag plus `seasonsSinceApplication`/`daysUntilStale` explicit so the agent knows when the drag starts.

## Cited files

- `lat.md/crops.md` (Soil — lime staleness clock)
- `lat.md/precision-agronomy.md` (soil tests, lime prescriptions)
- `lat.md/enterprise-economics.md` (LIME_STALE_SEASONS, within-horizon window)
- `src/farmbench/engine/soil-grading.ts#limeStaleStatus`, `#limeStalenessYieldFactor`, `#LIME_STALE_SEASONS`, `#LIME_STALE_DAYS_WITHIN_HORIZON`
- `src/farmbench/engine/soil.ts#applyLime`, `#phQualityFactor`
- `src/farmbench/engine/crop-operations.ts` (lime completion / `field.lime` stamp)
- `src/farmbench/engine/crop-completion-harvest.ts` (lime settlement call)
- `src/farmbench/tools/registry/observe.ts` (`get_soil_report` lime object)
- `src/farmbench/tools/registry/w3-read-tools.ts` (`recommend_lime`)
- `src/farmbench/tools/registry-work-order-lime.ts#createLimeWorkOrder`
- `src/farmbench/engine/observe-alerts.ts#fieldDecisionProjection`
