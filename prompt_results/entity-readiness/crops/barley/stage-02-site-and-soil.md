# Stage 2 — Site and soil — best and worst ground — Fully functional

**Verdict: Fully functional.** All claims below are labelled **source-verified** from direct reads of the current working tree; `runtime-probed: NOT RUN` where a dispatcher path would be needed. Design-map context came from the permitted `lat.md/` implementation docs (committed-artifact), never from `plans/` or `deferred/`.

## Evidence matrix

| Claim | Source symbol | Evidence class | Gate | Notes |
|---|---|---|---|---|
| Texture/field capacity/wilting point/trafficability | engine/soil.ts#createSoil,#updateSoilWithFlux,#isTrafficable,#soilTrafficabilityReason | source-verified | Effective | Read by agronomy before work. |
| pH sufficiency and compaction/stone penalties | engine/soil.ts#phQualityFactor; crop-completion-harvest.ts:225-269 (stone damage) | source-verified | Effective | Stone damage posts repairs and condition loss. |
| Fusarium pressure from preceding cereal | engine/crop-quality.ts#rotationPathogenPressure:1358 | source-verified | Effective | Host-group pressure clamped 0..1. |
| Preceding soybean/alfalfa/cover gives quality bonus | engine/crop-quality.ts:1395-1406,606-611 | source-verified | Effective | +2% quality, -0.05 weed pressure. |
| Mulch bonus reaches soil state | timing-curves.ts#MULCH_BONUS_CROPS:1066; crop-completion.ts:834 | source-verified | Effective | Barley is a member. |

## Complete trace

- **exposed** — `TOOL_REGISTRY` (src/farmbench/tools/registry.ts:579), `providerVisibleTools` (:741), `exportToolSchemas` (:807), `availableToolsForState` (:715), `normalizeToolArgKeys` (src/farmbench/tools/registry-types.ts:357), `validateToolArgs` (src/farmbench/runner/tool-validation.ts:43), `invokeTool` (src/farmbench/runner/dispatcher.ts:901) — source-verified.
- **reachable** — Soil state is visible through `get_soil_report` and `get_field_status` before work orders — source-verified.
- **executed** — `invokeToolCore` (dispatcher.ts:985) → tool handler → engine mutation → scheduler (`createSchedulerSystem`, src/farmbench/engine/scheduler/index.ts) → Night (`runTick`, src/farmbench/engine/tick.ts:80) — source-verified; runtime-probed NOT RUN.
- **effective** — Yield and quality multipliers consume persisted soil; no caller label substitutes — source-verified.
- **observable** — `buildObservation` (src/farmbench/engine/observe.ts:2702), `get_field_status` (src/farmbench/tools/registry/observability.ts:441), `get_crop_guide` (:1480) — source-verified.
- **settled** — `postLedgerEntry` (src/farmbench/engine/ledger.ts:141), `scoreFarmRun` (src/farmbench/engine/scoring.ts:968), `assertStateInvariants` (src/farmbench/engine/state/invariants.ts:115) — source-verified.
- **repeatable** — No fixed-seed dispatcher probe was run (no operator authorization); a second-season or terminal-state claim is `runtime-probed: NOT RUN` and is not asserted. Source paths for replay guards are listed per stage.
