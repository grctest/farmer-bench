# Stage 6 — Planting calendar — Partially functional

**Verdict: Partially functional.** Claims are **source-verified** from direct reads of the current tree; dispatcher-path claims are `runtime-probed: NOT RUN`. Design-map context is a `committed-artifact`, never `plans/` or `deferred/`.

## Evidence matrix

| Claim | Source symbol | Evidence class | Gate | Notes |
|---|---|---|---|---|
| Mar 25–Apr 30 window and Apr 1–20 optimum | sugar_beet.json#planting | source-verified | Observable | Published by guide. |
| 4 °C gate in both slope tables | timing-curves.ts#PLANTING_SLOPES.sugar_beet,#CALIBRATED_PLANTING_WINDOWS.sugar_beet:381 | source-verified | Executed | Consistent. |
| Day 130 deadline is non-RMA | timing-curves.ts:906-908; calibrated-finance.ts#RMA_CROP_PROFILES | source-verified | Effective | No sugar-beet policy. |
| Void factor 0.7 | timing-curves.ts#FINAL_PLANTING_VOID_FACTOR | source-verified | Effective | Advisory for this crop. |

## Complete trace

- **exposed** — `TOOL_REGISTRY` (src/farmbench/tools/registry.ts:579), `providerVisibleTools` (:741), `exportToolSchemas` (:807), `availableToolsForState` (:715), `normalizeToolArgKeys` (src/farmbench/tools/registry-types.ts:357), `validateToolArgs` (src/farmbench/runner/tool-validation.ts:43), `invokeTool` (src/farmbench/runner/dispatcher.ts:901) — source-verified.
- **reachable** — Late planting is committable but voids coverage signal — source-verified.
- **executed** — `invokeToolCore` (dispatcher.ts:985) → handler → engine mutation → scheduler (`createSchedulerSystem`, engine/scheduler/index.ts) → Night (`runTick`, engine/tick.ts:80) — source-verified; runtime-probed NOT RUN.
- **effective** — Engine mutations consume persisted field, stand, lot and ledger truth rather than caller labels — source-verified; runtime-probed NOT RUN.
- **observable** — `buildObservation` (engine/observe.ts:2702), `get_field_status` (tools/registry/observability.ts:441), `get_crop_guide` (:1480) — source-verified.
- **settled** — `postLedgerEntry` (engine/ledger.ts:141), `scoreFarmRun` (engine/scoring.ts:968), `assertStateInvariants` (engine/state/invariants.ts:115) — source-verified.
- **repeatable** — No fixed-seed dispatcher probe was run (no operator authorization); second-cycle and terminal-state claims are `runtime-probed: NOT RUN`.

## Stage findings

- SB-04 (Low): day-130 deadline is not an RMA deadline.
