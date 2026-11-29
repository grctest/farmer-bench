# Stage 13 — Profit, invariants, repeatability — Not verifiable

**Verdict: Not verifiable.** All claims below are labelled **source-verified** from direct reads of the current working tree; `runtime-probed: NOT RUN` where a dispatcher path would be needed. Design-map context came from the permitted `lat.md/` implementation docs (committed-artifact), never from `plans/` or `deferred/`.

## Evidence matrix

| Claim | Source symbol | Evidence class | Gate | Notes |
|---|---|---|---|---|
| Cost and revenue seams | engine/agronomy-charges.ts; crop-quality.ts#potatoCureOutcome; market-sale-paths.ts; scoring.ts#scoreFarmRun | source-verified | Settled | Engine posts both sides. |
| Reference 550 cwt × 1200¢ is paper gross | potato.json#yield_ceiling/#base_price | source-verified | N/A | Not realised profit. |
| Rotation/plow memory persists | field-history.ts#withFieldHistory; crop-completion.ts#PLOW_REQUIRED_AFTER_CROPS | source-verified | Repeatable | runtime-probed NOT RUN. |
| 365-day fixed-seed proof | runner/dispatcher.ts#invokeTool | runtime-probed: NOT RUN | Not verifiable | No authorized probe. |

## Complete trace

- **exposed** — `TOOL_REGISTRY` (src/farmbench/tools/registry.ts:579), `providerVisibleTools` (:741), `exportToolSchemas` (:807), `availableToolsForState` (:715), `normalizeToolArgKeys` (src/farmbench/tools/registry-types.ts:357), `validateToolArgs` (src/farmbench/runner/tool-validation.ts:43), `invokeTool` (src/farmbench/runner/dispatcher.ts:901) — source-verified.
- **reachable** — `availableToolsForState` (src/farmbench/tools/registry.ts:715) filters by phase, active domain and farm state; tool args are normalized and validated before any handler runs — source-verified.
- **executed** — `invokeToolCore` (dispatcher.ts:985) → tool handler → engine mutation → scheduler (`createSchedulerSystem`, src/farmbench/engine/scheduler/index.ts) → Night (`runTick`, src/farmbench/engine/tick.ts:80) — source-verified; runtime-probed NOT RUN.
- **effective** — Engine mutations consume persisted field, stand, lot and ledger truth rather than caller labels — source-verified; runtime-probed NOT RUN.
- **observable** — `buildObservation` (src/farmbench/engine/observe.ts:2702), `get_field_status` (src/farmbench/tools/registry/observability.ts:441), `get_crop_guide` (:1480) — source-verified.
- **settled** — Cost/revenue paths are source-verified; no profitability claim.
- **repeatable** — No fixed-seed dispatcher probe was run (no operator authorization); a second-season or terminal-state claim is `runtime-probed: NOT RUN` and is not asserted. Source paths for replay guards are listed per stage.

## Stage findings

- F-POT-03 (Medium): pollination boost is not an agent-facing decision.
- F-POT-04 (Low): not runtime-probed.
