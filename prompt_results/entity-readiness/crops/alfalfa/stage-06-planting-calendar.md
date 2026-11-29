# Stage 6 — Planting calendar — Partially functional

**Verdict: Partially functional.** Claims are **source-verified** from direct reads of the current tree; dispatcher-path claims are `runtime-probed: NOT RUN`. Design-map context is a `committed-artifact`, never `plans/` or `deferred/`.

## Evidence matrix

| Claim | Source symbol | Evidence class | Gate | Notes |
|---|---|---|---|---|
| Aug 10–Sep 10 window, no optimum | alfalfa.json#planting | source-verified | Observable | Published by guide. |
| Legacy 5 °C gate and gentle slopes | timing-curves.ts#PLANTING_SLOPES.alfalfa:120-130 | source-verified | Executed | No calibrated group. |
| Day 250 is non-RMA | timing-curves.ts:915; calibrated-finance.ts#RMA_CROP_PROFILES | source-verified | Effective | No alfalfa policy. |
| Establishment factor in year 1 | crop-quality.ts#alfalfaEstablishmentFactor:513; crop-completion.ts:901 | source-verified | Effective | Living caller. |

## Complete trace

- **exposed** — `TOOL_REGISTRY` (src/farmbench/tools/registry.ts:579), `providerVisibleTools` (:741), `exportToolSchemas` (:807), `availableToolsForState` (:715), `normalizeToolArgKeys` (src/farmbench/tools/registry-types.ts:357), `validateToolArgs` (src/farmbench/runner/tool-validation.ts:43), `invokeTool` (src/farmbench/runner/dispatcher.ts:901) — source-verified.
- **reachable** — Replant work order rebinds seed/labour/machine — source-verified; runtime-probed NOT RUN.
- **executed** — `invokeToolCore` (dispatcher.ts:985) → handler → engine mutation → scheduler (`createSchedulerSystem`, engine/scheduler/index.ts) → Night (`runTick`, engine/tick.ts:80) — source-verified; runtime-probed NOT RUN.
- **effective** — Engine mutations consume persisted field, stand, lot and ledger truth rather than caller labels — source-verified; runtime-probed NOT RUN.
- **observable** — `buildObservation` (engine/observe.ts:2702), `get_field_status` (tools/registry/observability.ts:441), `get_crop_guide` (:1480) — source-verified.
- **settled** — `postLedgerEntry` (engine/ledger.ts:141), `scoreFarmRun` (engine/scoring.ts:968), `assertStateInvariants` (engine/state/invariants.ts:115) — source-verified.
- **repeatable** — No fixed-seed dispatcher probe was run (no operator authorization); second-cycle and terminal-state claims are `runtime-probed: NOT RUN`.

## Stage findings

- AF-03 (Low): non-RMA deadline.
