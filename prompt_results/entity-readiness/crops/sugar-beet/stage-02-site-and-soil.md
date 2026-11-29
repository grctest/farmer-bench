# Stage 2 — Site and soil — Fully functional

**Verdict: Fully functional.** Claims are **source-verified** from direct reads of the current tree; dispatcher-path claims are `runtime-probed: NOT RUN`. Design-map context is a `committed-artifact`, never `plans/` or `deferred/`.

## Evidence matrix

| Claim | Source symbol | Evidence class | Gate | Notes |
|---|---|---|---|---|
| Soil class, pH, trafficability, stone | engine/soil.ts#createSoil,#phQualityFactor,#isTrafficable,#soilTrafficabilityReason | source-verified | Effective | Stones raise tare and break roots. |
| Rotation interval 3 and pathogen pressure | crop-quality.ts#ROTATION_INTERVAL_YEARS,#rotationPathogenPressure:1358; field-history.ts#rotationAcceptance | source-verified | Effective | Bounded four-season history. |
| Plow required after harvest | crop-completion.ts#PLOW_REQUIRED_AFTER_CROPS:199 | source-verified | Effective | runtime-probed NOT RUN. |

## Complete trace

- **exposed** — `TOOL_REGISTRY` (src/farmbench/tools/registry.ts:579), `providerVisibleTools` (:741), `exportToolSchemas` (:807), `availableToolsForState` (:715), `normalizeToolArgKeys` (src/farmbench/tools/registry-types.ts:357), `validateToolArgs` (src/farmbench/runner/tool-validation.ts:43), `invokeTool` (src/farmbench/runner/dispatcher.ts:901) — source-verified.
- **reachable** — Soil reasons published before work — source-verified.
- **executed** — `invokeToolCore` (dispatcher.ts:985) → handler → engine mutation → scheduler (`createSchedulerSystem`, engine/scheduler/index.ts) → Night (`runTick`, engine/tick.ts:80) — source-verified; runtime-probed NOT RUN.
- **effective** — Engine mutations consume persisted field, stand, lot and ledger truth rather than caller labels — source-verified; runtime-probed NOT RUN.
- **observable** — `buildObservation` (engine/observe.ts:2702), `get_field_status` (tools/registry/observability.ts:441), `get_crop_guide` (:1480) — source-verified.
- **settled** — `postLedgerEntry` (engine/ledger.ts:141), `scoreFarmRun` (engine/scoring.ts:968), `assertStateInvariants` (engine/state/invariants.ts:115) — source-verified.
- **repeatable** — No fixed-seed dispatcher probe was run (no operator authorization); second-cycle and terminal-state claims are `runtime-probed: NOT RUN`.
