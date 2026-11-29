# Stage 4 — Weather and climate — Fully functional

**Verdict: Fully functional.** All claims below are labelled **source-verified** from direct reads of the current working tree; `runtime-probed: NOT RUN` where a dispatcher path would be needed. Design-map context came from the permitted `lat.md/` implementation docs (committed-artifact), never from `plans/` or `deferred/`.

## Evidence matrix

| Claim | Source symbol | Evidence class | Gate | Notes |
|---|---|---|---|---|
| Celsius GDD and ×1.8 °F convention | engine/phenology.ts#gddForDay; lat.md/core-primitives#Units | source-verified | Executed | No ±32 conversion. |
| Crusting/replant economics | engine/timing-curves.ts#crustingEmergenceLossFraction,#replantTriggered,#replantEconomics | source-verified | Effective | Population-triggered replant. |
| Water stress and flowering heat | engine/yield.ts#WATER_STRESS_KY/#etDeficitYieldFactor; engine/timing-curves.ts#floweringHeatYieldFactor | source-verified | Effective | `waterStressFactor` is advisory only. |
| Fusarium/DON stamping | engine/crop-completion-harvest.ts#donRiskPct,#fusariumRejected | source-verified | Effective | Feeds `donAdjustedMycotoxinRisk`. |
| Flowering forecast published | engine/phenology.ts#predictedFloweringDayFor; observability.ts:635 | source-verified | Observable | Planning aid; no work booked automatically. |

## Complete trace

- **exposed** — `TOOL_REGISTRY` (src/farmbench/tools/registry.ts:579), `providerVisibleTools` (:741), `exportToolSchemas` (:807), `availableToolsForState` (:715), `normalizeToolArgKeys` (src/farmbench/tools/registry-types.ts:357), `validateToolArgs` (src/farmbench/runner/tool-validation.ts:43), `invokeTool` (src/farmbench/runner/dispatcher.ts:901) — source-verified.
- **reachable** — Forecast is published in observation before the fungicide window — source-verified.
- **executed** — `invokeToolCore` (dispatcher.ts:985) → tool handler → engine mutation → scheduler (`createSchedulerSystem`, src/farmbench/engine/scheduler/index.ts) → Night (`runTick`, src/farmbench/engine/tick.ts:80) — source-verified; runtime-probed NOT RUN.
- **effective** — Rain/humidity reach spray and disease overlays, not just notices — source-verified.
- **observable** — `buildObservation` (src/farmbench/engine/observe.ts:2702), `get_field_status` (src/farmbench/tools/registry/observability.ts:441), `get_crop_guide` (:1480) — source-verified.
- **settled** — `postLedgerEntry` (src/farmbench/engine/ledger.ts:141), `scoreFarmRun` (src/farmbench/engine/scoring.ts:968), `assertStateInvariants` (src/farmbench/engine/state/invariants.ts:115) — source-verified.
- **repeatable** — No fixed-seed dispatcher probe was run (no operator authorization); a second-season or terminal-state claim is `runtime-probed: NOT RUN` and is not asserted. Source paths for replay guards are listed per stage.
