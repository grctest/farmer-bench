# Stage 10 — Sale economics by florist grade — Fully functional

**Verdict: Fully functional.** Claims are **source-verified** from direct reads of current source; dispatcher-path claims are `runtime-probed: NOT RUN`. Prior folder text is `committed-artifact` only.

## Evidence matrix

| Claim | Source symbol | Evidence class | Gate | Notes |
|---|---|---|---|---|
| Per-bunch quote and grade haircuts | cut_flowers.json#base_price=650¢/bunch; grade-discounts.ts#GRADE_DISCOUNTS | source-verified | Effective | florist_a 0, cull 0.65. |
| Unit-aware channels | markets.json:91-122 (florist_direct +18%, flower_cull -60%); market-channels.ts#marketChannelsToolEntries | source-verified | Effective | Capacity unit=`bunch`. |
| No caller price/grade override | market-sale-paths.ts#settledLotPriceCents:205-290; storage.ts:1091-1098 (ignoredArgs) | source-verified | Effective | Source-verified. |
| Decay flows into price | flower-quality.ts#advanceFlowerQuality; market-sale-paths.ts#settledLotPriceCents | source-verified | Effective | Warm-held lot earns less. |

## Complete trace

- **exposed** — `TOOL_REGISTRY` (src/farmbench/tools/registry.ts:579), `providerVisibleTools` (:741), `exportToolSchemas` (:807), `availableToolsForState` (:715), `normalizeToolArgKeys` (registry-types.ts:357), `validateToolArgs` (runner/tool-validation.ts:43), `invokeTool` (runner/dispatcher.ts:901) — source-verified.
- **reachable** — `availableToolsForState` (registry.ts:715) filters by phase/domain/state; args normalized and validated before handlers — source-verified.
- **executed** — `invokeToolCore` (dispatcher.ts:985) → handler → engine mutation → scheduler (engine/scheduler/index.ts) → Night (`runTick`, engine/tick.ts:80) — source-verified; runtime-probed NOT RUN.
- **effective** — Grade a earns strictly more than b/c/cull — source-derived; runtime-probed NOT RUN.
- **observable** — `buildObservation` (engine/observe.ts:2702), `get_field_status` (tools/registry/observability.ts:441), `get_crop_guide` (:1480) — source-verified.
- **settled** — `postLedgerEntry` (engine/ledger.ts:141), `scoreFarmRun` (engine/scoring.ts:968), `assertStateInvariants` (engine/state/invariants.ts:115) — source-verified.
- **repeatable** — No fixed-seed dispatcher probe was run (no operator authorization); second-cycle and terminal-state claims are `runtime-probed: NOT RUN`.
