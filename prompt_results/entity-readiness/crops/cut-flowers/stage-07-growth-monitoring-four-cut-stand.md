# Stage 7 — Growth, monitoring and four-cut stand — Partially functional

**Verdict: Partially functional.** Claims are **source-verified** from direct reads of current source; dispatcher-path claims are `runtime-probed: NOT RUN`. Prior folder text is `committed-artifact` only.

## Evidence matrix

| Claim | Source symbol | Evidence class | Gate | Notes |
|---|---|---|---|---|
| Stand advances to flowering repeatedly | phenology.ts#createCropStand,#gddForDay,#stageForGdd; crop-completion.ts:1340-1357 | source-verified | Executed | Non-final cut resets stand. |
| Flowering day published | observability.ts:635; phenology.ts#predictedFloweringDayFor | source-verified | Observable | General stand field. |
| Cut counter not published | flower-contract.ts:162-185; crop-completion.ts:1325; observability.ts:877 (alfalfa cutIndex only) | source-verified | Observable | Prompt requires cut number 1–4. |

## Complete trace

- **exposed** — `TOOL_REGISTRY` (src/farmbench/tools/registry.ts:579), `providerVisibleTools` (:741), `exportToolSchemas` (:807), `availableToolsForState` (:715), `normalizeToolArgKeys` (registry-types.ts:357), `validateToolArgs` (runner/tool-validation.ts:43), `invokeTool` (runner/dispatcher.ts:901) — source-verified.
- **reachable** — `availableToolsForState` (registry.ts:715) filters by phase/domain/state; args normalized and validated before handlers — source-verified.
- **executed** — `invokeToolCore` (dispatcher.ts:985) → handler → engine mutation → scheduler (engine/scheduler/index.ts) → Night (`runTick`, engine/tick.ts:80) — source-verified; runtime-probed NOT RUN.
- **effective** — Engine mutations consume persisted field, stand, lot and ledger truth rather than caller labels — source-verified; runtime-probed NOT RUN.
- **observable** — Population, stage and predicted flowering day are visible; the flower cut counter is not — source-verified.
- **settled** — `postLedgerEntry` (engine/ledger.ts:141), `scoreFarmRun` (engine/scoring.ts:968), `assertStateInvariants` (engine/state/invariants.ts:115) — source-verified.
- **repeatable** — No fixed-seed dispatcher probe was run (no operator authorization); second-cycle and terminal-state claims are `runtime-probed: NOT RUN`.

## Stage findings

- CF-04 (Medium): cut-number/GDD-to-next-cut observation gap.
