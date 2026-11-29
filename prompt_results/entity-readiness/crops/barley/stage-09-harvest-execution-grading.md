# Stage 9 — Harvest execution and grading — Fully functional

**Verdict: Fully functional.** All claims below are labelled **source-verified** from direct reads of the current working tree; `runtime-probed: NOT RUN` where a dispatcher path would be needed. Design-map context came from the permitted `lat.md/` implementation docs (committed-artifact), never from `plans/` or `deferred/`.

## Evidence matrix

| Claim | Source symbol | Evidence class | Gate | Notes |
|---|---|---|---|---|
| Header scope and combine settings | engine/scheduler/machine-capability.ts#headerCoversCrop; engine/harvest.ts#combineLossFromSettings,#headerMismatchOutcome,#rockIngestionOutcome | source-verified | Executed | Wrong header refused at order creation. |
| Malting vs feed from persisted inputs | engine/crop-quality.ts#maltingBarleyQuality:1561; crop-completion-harvest.ts:669-700 | source-verified | Effective | 9–12.5%, ≤13.5%, ≥95%, ≥0.75, DON reject. |
| Integer bushels at 48 lb/bu and severe gate | engine/harvest.ts#harvestToInventory; grain-handling.json#barley | source-verified | Settled | 15% severe gate is a spot rejection threshold. |
| Rejected work rolls back | runner/dispatcher.ts#invokeTool#invokeBatch | source-verified | Recoverable | runtime-probed NOT RUN. |

## Complete trace

- **exposed** — `TOOL_REGISTRY` (src/farmbench/tools/registry.ts:579), `providerVisibleTools` (:741), `exportToolSchemas` (:807), `availableToolsForState` (:715), `normalizeToolArgKeys` (src/farmbench/tools/registry-types.ts:357), `validateToolArgs` (src/farmbench/runner/tool-validation.ts:43), `invokeTool` (src/farmbench/runner/dispatcher.ts:901) — source-verified.
- **reachable** — `availableToolsForState` (src/farmbench/tools/registry.ts:715) filters by phase, active domain and farm state; tool args are normalized and validated before any handler runs — source-verified.
- **executed** — `invokeToolCore` (dispatcher.ts:985) → tool handler → engine mutation → scheduler (`createSchedulerSystem`, src/farmbench/engine/scheduler/index.ts) → Night (`runTick`, src/farmbench/engine/tick.ts:80) — source-verified; runtime-probed NOT RUN.
- **effective** — Grade, protein, germination and DON status persist on the lot — source-verified.
- **observable** — `buildObservation` (src/farmbench/engine/observe.ts:2702), `get_field_status` (src/farmbench/tools/registry/observability.ts:441), `get_crop_guide` (:1480) — source-verified.
- **settled** — `L-<order.id>` lot id is the idempotency key — source-verified.
- **repeatable** — No fixed-seed dispatcher probe was run (no operator authorization); a second-season or terminal-state claim is `runtime-probed: NOT RUN` and is not asserted. Source paths for replay guards are listed per stage.

## Stage findings

- F-BAR-04 (High): straw byproduct ledger entry at creation.
