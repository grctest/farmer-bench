# Stage 4 — Damage and replant

**Stage verdict:** Partially functional · **Technical:** Partially functional · **Economic:** Not verifiable (source-only; no persona season run).

**Evidence labels:** source-verified (current tree) · committed-artifact (repo docs/reference) · historical (prior audit, leads only). No runtime-probed claims.

**Audit frame:** seed: not probed (source-only) · rulesetId: standard (default per root README) · opening scenario id: not probed · horizon: 365 days.

## Scope

get_replant_advice (*) and field observations for crusting emergence loss, frost kill, population triggers and season feasibility; plant_field replant:true or zone terminate/replant; damage persisted by agronomy/Night and non-destructive failures.

## Evidence chain

| Link | Current source | What it establishes | Label |
|---|---|---|---|
| Registry entry + phase | `src/farmbench/tools/registry/observability.ts#get_replant_advice — observe, '*'` | one registered read | source-verified |
| Provider schema / fallback / aliases | `src/farmbench/tools/input-schema-fallbacks.json#get_replant_advice` | fieldId/cropId/plantingDay keys admitted | source-verified |
| Dispatcher validation | `src/farmbench/runner/tool-validation.ts#validateToolArgs` | generated validation | source-verified |
| Handler | `src/farmbench/tools/registry/observability.ts#get_replant_advice` | reads emergedPlantsPerAcre and crust data | source-verified |
| Engine mutation | `src/farmbench/engine/agronomy.ts#createAgronomySystem` | Night writes emergedPlantsPerAcre and crustRain48hMm | source-verified |
| Scheduler / Night caller | `N/A — advice is synchronous; replant uses plant work order activation` | no separate Night caller for advice | source-verified |
| Persisted state / invariants | `src/farmbench/engine/crop-zones.ts#replantTriggered / #crustingEmergenceLossFraction` | population and crust loss persisted/applied | source-verified |
| Observation | `src/farmbench/engine/observe.ts#buildObservation` | damage alerts surfaced | source-verified |
| Ledger / NAV / scoring | `src/farmbench/engine/crop-completion.ts#applyCropWorkOrderCompletion` | replant:true completion rewrites stand | source-verified |

## Positive path

Agronomy Night writes stand emergence and crust rain; get_replant_advice consumes those fields and plant_field replant:true follows the normal bound/queued work-order path.

## Negative / guard path

Callers can steer the advice with a different plantingDay (V28-02); a failed replant attempt returns a rejection without destroying the prior stand.

## Exact citations

- `src/farmbench/engine/agronomy.ts#createAgronomySystem`
- `src/farmbench/tools/registry-work-order-planting.ts#createPlantingWorkOrder`
- `src/farmbench/engine/timing-curves.ts#replantTriggered`

## Stage findings

| ID | Severity | Finding |
|---|---|---|
| V28-02 | Low | advisory planting-day override. |
