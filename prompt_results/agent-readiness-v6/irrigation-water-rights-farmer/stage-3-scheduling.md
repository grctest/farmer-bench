# Stage 3 — Scheduling

**Stage verdict:** Partially functional · **Technical:** Partially functional · **Economic:** Not verifiable (source-only; no persona season run).

**Evidence labels:** source-verified (current tree) · committed-artifact (repo docs/reference) · historical (prior audit, leads only). No runtime-probed claims.

**Audit frame:** seed: not probed (source-only) · rulesetId: standard (default per root README) · opening scenario id: not probed · horizon: 365 days.

## Scope

irrigate_field (M/A/E) for bounded mm and machine/operator binding; schedule_irrigation (M/A/E) noisy sensor advice; inspect_pivot (*); activation path, well/pump failure, stage-weighted demand, energy posting and retry safety.

## Evidence chain

| Link | Current source | What it establishes | Label |
|---|---|---|---|
| Registry entry + phase | `src/farmbench/tools/registry/field-work.ts#irrigate_field / #inspect_pivot; src/farmbench/tools/registry/crop-animal-expansion.ts#schedule_irrigation` | entries present with declared phases | source-verified |
| Provider schema / fallback / aliases | `src/farmbench/tools/input-schema-fallbacks.json#irrigate_field` | mm/depthMm/depth_mm/machineId/operatorId admitted | source-verified |
| Dispatcher validation | `src/farmbench/tools/registry.ts#REQUIRED_TOOL_ARGS` | irrigate_field requires fieldId and mm alternatives | source-verified |
| Handler | `src/farmbench/tools/registry/field-work.ts#irrigate_field` | checks failed assets and feasibility before returning an order | source-verified |
| Engine mutation | `src/farmbench/engine/water-rights.ts#applyIrrigateCompletion` | completion applies soil water, energy and stage weighting | source-verified |
| Scheduler / Night caller | `src/farmbench/tools/registry-work-order-activation.ts#activateOperationWorkOrder` | proposed orders activate with real resources | source-verified |
| Persisted state / invariants | `src/farmbench/engine/crop-completion.ts#applyCropWorkOrderCompletion` | irrigation work order completion dispatched | source-verified |
| Observation | `src/farmbench/engine/observe.ts#buildObservation` | proposed/paused orders surface enabling tools | source-verified |
| Ledger / NAV / scoring | `src/farmbench/engine/ledger.ts#postLedgerEntry` | pumping electricity expense posted on completion | source-verified |

## Positive path

A feasible order with bound machine/operator completes into soil water and posts energy; sensor advice creates an irrigate work order with the advised mm and hides exact moisture behind a coarse band.

## Negative / guard path

IRRIGATION_ASSET_FAILED for failed well/pump, feasibility codes for missing/short rights, NO_IRRIGATION_NEEDED for sensor advice, and queued-order activation rather than double-counted water on retries.

## Exact citations

- `src/farmbench/tools/registry/field-work.ts#irrigate_field`
- `src/farmbench/engine/water-rights.ts#checkIrrigationFeasibility`
- `src/farmbench/engine/water-rights.ts#applyIrrigateCompletion`
- `src/farmbench/engine/sensor-irrigation.ts#sensorIrrigationAdvice`

## Stage findings

No stage-specific defect confirmed in the current tree; see `findings-and-fixes.md` for cross-stage items.
