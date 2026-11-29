# Stage 6 — Planting calendar — Partially functional

**Verdict: Partially functional.** All claims below are labelled **source-verified** from direct reads of the current working tree; `runtime-probed: NOT RUN` where a dispatcher path would be needed. Design-map context came from the permitted `lat.md/` implementation docs (committed-artifact), never from `plans/` or `deferred/`.

## Evidence matrix

| Claim | Source symbol | Evidence class | Gate | Notes |
|---|---|---|---|---|
| Mar 20–Apr 25 window and optimum | catalog/data/crops/barley.json#planting | source-verified | Observable | Published by `get_crop_guide`. |
| Legacy 4 °C gate | engine/timing-curves.ts#PLANTING_SLOPES.barley | source-verified | Executed | Contract-consistent. |
| Calibrated spring-grain gate is 3 °C | engine/timing-curves.ts:341-346,395 | source-verified | Executed | Conflict with the 4 °C contract. |
| Final planting 125 and void factor 0.7 | engine/timing-curves.ts:906-940,981 | source-verified | Effective | Non-RMA extension date. |
| Replant rebinds seed/labour/machine | scheduler/index.ts; tool-plumbing#Work-order variants | source-verified | Executed | runtime-probed NOT RUN. |

## Complete trace

- **exposed** — `TOOL_REGISTRY` (src/farmbench/tools/registry.ts:579), `providerVisibleTools` (:741), `exportToolSchemas` (:807), `availableToolsForState` (:715), `normalizeToolArgKeys` (src/farmbench/tools/registry-types.ts:357), `validateToolArgs` (src/farmbench/runner/tool-validation.ts:43), `invokeTool` (src/farmbench/runner/dispatcher.ts:901) — source-verified.
- **reachable** — `plant_field` binds or queues; calibrated gate admits a 3.5 °C seedbed the prompt says should be refused — source-verified.
- **executed** — `invokeToolCore` (dispatcher.ts:985) → tool handler → engine mutation → scheduler (`createSchedulerSystem`, src/farmbench/engine/scheduler/index.ts) → Night (`runTick`, src/farmbench/engine/tick.ts:80) — source-verified; runtime-probed NOT RUN.
- **effective** — Late planting takes the void factor and late tiers; crop-specific gate conflict remains — source-verified.
- **observable** — `buildObservation` (src/farmbench/engine/observe.ts:2702), `get_field_status` (src/farmbench/tools/registry/observability.ts:441), `get_crop_guide` (:1480) — source-verified.
- **settled** — `postLedgerEntry` (src/farmbench/engine/ledger.ts:141), `scoreFarmRun` (src/farmbench/engine/scoring.ts:968), `assertStateInvariants` (src/farmbench/engine/state/invariants.ts:115) — source-verified.
- **repeatable** — No fixed-seed dispatcher probe was run (no operator authorization); a second-season or terminal-state claim is `runtime-probed: NOT RUN` and is not asserted. Source paths for replay guards are listed per stage.

## Stage findings

- F-BAR-02 (Medium): 3 °C calibrated gate vs 4 °C published contract.
