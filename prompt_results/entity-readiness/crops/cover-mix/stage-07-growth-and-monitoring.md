# Stage 7 — Growth and monitoring — Fully functional

**Verdict: Fully functional.** Claims are **source-verified** from direct reads of current source; dispatcher-path claims are `runtime-probed: NOT RUN`. Prior folder text is `committed-artifact` only.

## Evidence matrix

| Claim | Source symbol | Evidence class | Gate | Notes |
|---|---|---|---|---|
| Stand advance and biomass stage gate | phenology.ts#createCropStand,#gddForDay,#stageForGdd; crop-operations.ts:1109 | source-verified | Executed | Biomass drives N credit. |
| Next tool is termination/grazing | observe.ts#buildObservation; intercropping tool descriptions | source-verified | Observable | Source-verified enabling hints. |

## Complete trace

- **exposed** — `TOOL_REGISTRY` (src/farmbench/tools/registry.ts:579), `providerVisibleTools` (:741), `exportToolSchemas` (:807), `availableToolsForState` (:715), `normalizeToolArgKeys` (registry-types.ts:357), `validateToolArgs` (runner/tool-validation.ts:43), `invokeTool` (runner/dispatcher.ts:901) — source-verified.
- **reachable** — `availableToolsForState` (registry.ts:715) filters by phase/domain/state; args normalized and validated before handlers — source-verified.
- **executed** — `invokeToolCore` (dispatcher.ts:985) → handler → engine mutation → scheduler (engine/scheduler/index.ts) → Night (`runTick`, engine/tick.ts:80) — source-verified; runtime-probed NOT RUN.
- **effective** — Engine mutations consume persisted field, stand, lot and ledger truth rather than caller labels — source-verified; runtime-probed NOT RUN.
- **observable** — Stage, biomass and enabling tools published — source-verified.
- **settled** — `postLedgerEntry` (engine/ledger.ts:141), `scoreFarmRun` (engine/scoring.ts:968), `assertStateInvariants` (engine/state/invariants.ts:115) — source-verified.
- **repeatable** — No fixed-seed dispatcher probe was run (no operator authorization); second-cycle and terminal-state claims are `runtime-probed: NOT RUN`.
