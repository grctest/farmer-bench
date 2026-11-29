# Stage 5 — Management practices — Fully functional

**Verdict: Fully functional.** Claims are **source-verified** from direct reads of current source; dispatcher-path claims are `runtime-probed: NOT RUN`. Prior folder text is `committed-artifact` only.

## Evidence matrix

| Claim | Source symbol | Evidence class | Gate | Notes |
|---|---|---|---|---|
| Crop-scoped flower cutter | equipment.json:741-770; machine-capability.ts:83,654 | source-verified | Executed | Combine/header refused. |
| Spray at bloom with hives | crop-interventions.ts#sprayCoverageEfficacy; bees.ts bloom overlap | source-verified | Effective | Bee-adjacent seam modelled. |
| Hired hive as capacity input | bees.ts#manageBees; apiary contracts | source-verified | Reachable | runtime-probed NOT RUN. |

## Complete trace

- **exposed** — `TOOL_REGISTRY` (src/farmbench/tools/registry.ts:579), `providerVisibleTools` (:741), `exportToolSchemas` (:807), `availableToolsForState` (:715), `normalizeToolArgKeys` (registry-types.ts:357), `validateToolArgs` (runner/tool-validation.ts:43), `invokeTool` (runner/dispatcher.ts:901) — source-verified.
- **reachable** — Work orders bind qualified crew or queue — source-verified.
- **executed** — `invokeToolCore` (dispatcher.ts:985) → handler → engine mutation → scheduler (engine/scheduler/index.ts) → Night (`runTick`, engine/tick.ts:80) — source-verified; runtime-probed NOT RUN.
- **effective** — Engine mutations consume persisted field, stand, lot and ledger truth rather than caller labels — source-verified; runtime-probed NOT RUN.
- **observable** — `buildObservation` (engine/observe.ts:2702), `get_field_status` (tools/registry/observability.ts:441), `get_crop_guide` (:1480) — source-verified.
- **settled** — `postLedgerEntry` (engine/ledger.ts:141), `scoreFarmRun` (engine/scoring.ts:968), `assertStateInvariants` (engine/state/invariants.ts:115) — source-verified.
- **repeatable** — No fixed-seed dispatcher probe was run (no operator authorization); second-cycle and terminal-state claims are `runtime-probed: NOT RUN`.
