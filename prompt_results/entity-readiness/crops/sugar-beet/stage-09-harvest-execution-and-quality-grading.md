# Stage 9 — Harvest execution and quality grading — Fully functional

**Verdict: Fully functional.** Claims are **source-verified** from direct reads of the current tree; dispatcher-path claims are `runtime-probed: NOT RUN`. Design-map context is a `committed-artifact`, never `plans/` or `deferred/`.

## Evidence matrix

| Claim | Source symbol | Evidence class | Gate | Notes |
|---|---|---|---|---|
| Scoped lifter and root breakage/tare | equipment.json:883; machine-capability.ts:83,741; crop-quality.ts#sugarBeetQuality | source-verified | Executed | Root-weight lot has no test weight. |
| US No.1/No.2/sample and 0.75–1.2 factor | crop-quality.ts:307-339; observability.ts:848-857 | source-verified | Effective | Persisted on lot. |
| 35 t/ac as integer tonnes | sugar_beet.json#yield_ceiling; harvest.ts#harvestToInventory | source-verified | Settled | runtime-probed NOT RUN. |

## Complete trace

- **exposed** — `TOOL_REGISTRY` (src/farmbench/tools/registry.ts:579), `providerVisibleTools` (:741), `exportToolSchemas` (:807), `availableToolsForState` (:715), `normalizeToolArgKeys` (src/farmbench/tools/registry-types.ts:357), `validateToolArgs` (src/farmbench/runner/tool-validation.ts:43), `invokeTool` (src/farmbench/runner/dispatcher.ts:901) — source-verified.
- **reachable** — `availableToolsForState` (registry.ts:715) filters by phase/domain/state; args are normalized and validated before the handler runs — source-verified.
- **executed** — `invokeToolCore` (dispatcher.ts:985) → handler → engine mutation → scheduler (`createSchedulerSystem`, engine/scheduler/index.ts) → Night (`runTick`, engine/tick.ts:80) — source-verified; runtime-probed NOT RUN.
- **effective** — Grade and nutrient export persist — source-verified.
- **observable** — `buildObservation` (engine/observe.ts:2702), `get_field_status` (tools/registry/observability.ts:441), `get_crop_guide` (:1480) — source-verified.
- **settled** — `postLedgerEntry` (engine/ledger.ts:141), `scoreFarmRun` (engine/scoring.ts:968), `assertStateInvariants` (engine/state/invariants.ts:115) — source-verified.
- **repeatable** — No fixed-seed dispatcher probe was run (no operator authorization); second-cycle and terminal-state claims are `runtime-probed: NOT RUN`.

## Stage findings

- SB-02 (Medium): private helpers behind public wrappers.
