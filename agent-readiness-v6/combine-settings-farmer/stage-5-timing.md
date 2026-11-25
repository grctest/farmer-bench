# Stage 5 — Timing

**Stage verdict:** Partially functional · **Technical:** Partially functional · **Economic:** Not verifiable (source-only; no persona season run).

**Evidence labels:** source-verified (current tree) · committed-artifact (repo docs/reference) · historical (prior audit, leads only). No runtime-probed claims.

**Audit frame:** seed: not probed (source-only) · rulesetId: standard (default per root README) · opening scenario id: not probed · horizon: 365 days.

## Scope

Work-window suitability, soil trafficability, forecast frost, calibrated dry-down/shatter, moisture-coupled loss and operator skill at completion; overrides explicit and priced and queued orders revalidate rather than completing with stale truth.

## Evidence chain

| Link | Current source | What it establishes | Label |
|---|---|---|---|
| Registry entry + phase | `src/farmbench/tools/registry/work-windows.ts#workWindowToolEntries; src/farmbench/tools/registry/field-work.ts#harvest_field` | window read and harvest mutation registered | source-verified |
| Provider schema / fallback / aliases | `src/farmbench/tools/input-schema-fallbacks.json#harvest_field` | maturityAtCut/forecastMinC/trafficOverride keys admitted | source-verified |
| Dispatcher validation | `src/farmbench/runner/tool-validation.ts#validateToolArgs` | generated validation | source-verified |
| Handler | `src/farmbench/tools/registry-work-order-harvest.ts#createHarvestWorkOrder` | reads work-window/traffic inputs | source-verified |
| Engine mutation | `src/farmbench/engine/work-windows.ts#assessWorkWindow; src/farmbench/engine/soil.ts#isTrafficable; src/farmbench/engine/harvest-moisture.ts#moistureCoupledHarvestLossPct` | window/traffic/moisture math | source-verified |
| Scheduler / Night caller | `src/farmbench/tools/registry-work-order-activation.ts#activateOperationWorkOrder` | queued activation revalidates resources | source-verified |
| Persisted state / invariants | `src/farmbench/engine/crop-completion.ts#applyCropWorkOrderCompletion` | workerSkillFactor applied at completion | source-verified |
| Observation | `src/farmbench/engine/work-windows.ts#workWindowAlerts` | window alerts surfaced | source-verified |
| Ledger / NAV / scoring | `src/farmbench/engine/workforce.ts#workerSkillFactor` | skill from persisted worker state | source-verified |

## Positive path

assessWorkWindow and workWindowAlerts have live observation callers; workerSkillFactor is read from state at completion rather than a caller label.

## Negative / guard path

Overrides are explicit; no runtime proof that a queued order revalidates stale weather at activation.

## Exact citations

- `src/farmbench/engine/work-windows.ts#assessWorkWindow`
- `src/farmbench/engine/soil.ts#isTrafficable`
- `src/farmbench/engine/workforce.ts#workerSkillFactor`
- `src/farmbench/engine/harvest-moisture.ts#moistureCoupledHarvestLossPct`

## Stage findings

No stage-specific defect confirmed in the current tree; see `findings-and-fixes.md` for cross-stage items.
