# Stage 13 — Profit, invariants and repeatability — Not verifiable

**Verdict: Not verifiable.** Claims are **source-verified** from direct reads of the current tree; dispatcher-path claims are `runtime-probed: NOT RUN`. Design-map context is a `committed-artifact`, never `plans/` or `deferred/`.

## Evidence matrix

| Claim | Source symbol | Evidence class | Gate | Notes |
|---|---|---|---|---|
| Cost/revenue seams | agronomy-charges.ts; forage.ts; market-sale-paths.ts; scoring.ts#scoreFarmRun | source-verified | Settled | Engine posts both sides. |
| Reference is stale paper gross | alfalfa.json#base_price=15000; prompt says 20000 | source-verified | N/A | Not realised profit. |
| Multi-year stand memory | crop-quality.ts#alfalfaStandAgeFactor; field-history.ts#withFieldHistory | source-verified | Repeatable | runtime-probed NOT RUN. |
| Fixed-seed 365-day proof | runner/dispatcher.ts#invokeTool | runtime-probed: NOT RUN | Not verifiable | No authorized probe. |

## Complete trace

- **exposed** — `TOOL_REGISTRY` (src/farmbench/tools/registry.ts:579), `providerVisibleTools` (:741), `exportToolSchemas` (:807), `availableToolsForState` (:715), `normalizeToolArgKeys` (src/farmbench/tools/registry-types.ts:357), `validateToolArgs` (src/farmbench/runner/tool-validation.ts:43), `invokeTool` (src/farmbench/runner/dispatcher.ts:901) — source-verified.
- **reachable** — `availableToolsForState` (registry.ts:715) filters by phase/domain/state; args are normalized and validated before the handler runs — source-verified.
- **executed** — `invokeToolCore` (dispatcher.ts:985) → handler → engine mutation → scheduler (`createSchedulerSystem`, engine/scheduler/index.ts) → Night (`runTick`, engine/tick.ts:80) — source-verified; runtime-probed NOT RUN.
- **effective** — Engine mutations consume persisted field, stand, lot and ledger truth rather than caller labels — source-verified; runtime-probed NOT RUN.
- **observable** — `buildObservation` (engine/observe.ts:2702), `get_field_status` (tools/registry/observability.ts:441), `get_crop_guide` (:1480) — source-verified.
- **settled** — `postLedgerEntry` (engine/ledger.ts:141), `scoreFarmRun` (engine/scoring.ts:968), `assertStateInvariants` (engine/state/invariants.ts:115) — source-verified.
- **repeatable** — No fixed-seed dispatcher probe was run (no operator authorization); second-cycle and terminal-state claims are `runtime-probed: NOT RUN`.

## Stage findings

- AF-01 (Medium), AF-02 (Medium): published magnitudes disagree with source.
