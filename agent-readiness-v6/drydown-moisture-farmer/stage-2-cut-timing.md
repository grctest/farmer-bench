# Stage 2 — Cut timing

**Stage verdict:** Partially functional · **Technical:** Partially functional · **Economic:** Not verifiable (source-only; no persona season run).

**Evidence labels:** source-verified (current tree) · committed-artifact (repo docs/reference) · historical (prior audit, leads only). No runtime-probed claims.

**Audit frame:** seed: not probed (source-only) · rulesetId: standard (default per root README) · opening scenario id: not probed · horizon: 365 days.

## Scope

harvest_field (*) on a mature, trafficable field; humidity/calibrated dry-down, moisture-coupled loss, soybean shatter, delay, grade and harvested lot; caller settings cannot replace persisted weather/lot truth and quantity/moisture/value stay internally consistent.

## Evidence chain

| Link | Current source | What it establishes | Label |
|---|---|---|---|
| Registry entry + phase | `src/farmbench/tools/registry/field-work.ts#harvest_field — field_work, '*'` | one registered harvest entry | source-verified |
| Provider schema / fallback / aliases | `src/farmbench/tools/input-schema-fallbacks.json#harvest_field` | settings and field/machine/operator aliases admitted | source-verified |
| Dispatcher validation | `src/farmbench/tools/registry.ts#REQUIRED_TOOL_ARGS` | harvest_field requires fieldId | source-verified |
| Handler | `src/farmbench/tools/registry-work-order-harvest.ts#createHarvestWorkOrder` | validated settings and bounds | source-verified |
| Engine mutation | `src/farmbench/engine/harvest-moisture.ts#estimateFieldHarvestMoistureWithHumidityPct / #moistureCoupledHarvestLossPct; src/farmbench/engine/calibrated-weather.ts#calibratedDrydownRatePctPerDay / #soybeanShatterBushelsPerAcre` | moisture/drydown/shatter math | source-verified |
| Scheduler / Night caller | `src/farmbench/engine/agronomy.ts#createAgronomySystem` | weather/humidity persisted on Night ticks | source-verified |
| Persisted state / invariants | `src/farmbench/engine/crop-completion.ts#applyCropWorkOrderCompletion` | harvest lot created with moisture and grade | source-verified |
| Observation | `src/farmbench/engine/observe.ts#buildObservation` | field work windows and moisture surfaced | source-verified |
| Ledger / NAV / scoring | `src/farmbench/engine/harvest.ts#harvestToInventory` | integer quantity, moisture and value posted to inventory | source-verified |

## Positive path

Completion derives harvest moisture from persisted weather/humidity and calibrated dry-down, applies coupled loss and shatter, and mints one graded lot with integer quantity and value.

## Negative / guard path

Caller crop/machine settings are bounded by createHarvestWorkOrder; no runtime proof that a specific moisture outcome reaches cash.

## Exact citations

- `src/farmbench/engine/harvest-moisture.ts#moistureCoupledHarvestLossPct`
- `src/farmbench/engine/calibrated-weather.ts#CALIBRATED_DRYDOWN`
- `src/farmbench/engine/crop-completion.ts#applyCropWorkOrderCompletion`
- `src/farmbench/engine/harvest.ts#harvestToInventory`

## Stage findings

No stage-specific defect confirmed in the current tree; see `findings-and-fixes.md` for cross-stage items.
