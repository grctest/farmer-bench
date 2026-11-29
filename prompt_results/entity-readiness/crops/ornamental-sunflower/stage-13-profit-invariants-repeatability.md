# Stage 13 — Profit, invariants, repeatability — Not verifiable

**Verdict: Not verifiable.** Claims are **source-verified** from direct reads of current source; dispatcher-path claims are `runtime-probed: NOT RUN`. Prior folder text is `committed-artifact` only.

## Evidence matrix

| Claim | Source symbol | Evidence class | Gate | Notes |
|---|---|---|---|---|
| Hive cost and bunch revenue seams | bees.ts apiary contract; flower-enterprise.ts:72,138; labor.ts#postFlowerCutLabour; market-sale-paths.ts | source-verified | Settled | Engine posts both sides. |
| Paper gross not profit | sunflower_flowers.json#yield_ceiling/#base_price, estimate/low provenance | source-verified | N/A | Not realised. |
| Rotation and cut counter persist | crop-quality.ts:1298-1312; flower-contract.ts#createFlowerCuttingState | source-verified | Repeatable | runtime-probed NOT RUN. |
| Fixed-seed 365-day proof | runner/dispatcher.ts#invokeTool | runtime-probed: NOT RUN | Not verifiable | No authorized probe. |

## Complete trace

- **exposed** — `TOOL_REGISTRY` (src/farmbench/tools/registry.ts:579), `providerVisibleTools` (:741), `exportToolSchemas` (:807), `availableToolsForState` (:715), `normalizeToolArgKeys` (registry-types.ts:357), `validateToolArgs` (runner/tool-validation.ts:43), `invokeTool` (runner/dispatcher.ts:901) — source-verified.
- **reachable** — `availableToolsForState` (registry.ts:715) filters by phase/domain/state; args normalized/validated before handlers — source-verified.
- **executed** — `invokeToolCore` (dispatcher.ts:985) → handler → engine mutation → scheduler (engine/scheduler/index.ts) → Night (`runTick`, engine/tick.ts:80) — source-verified; runtime-probed NOT RUN.
- **effective** — Engine mutations consume persisted field, stand, lot and ledger truth rather than caller labels — source-verified; runtime-probed NOT RUN.
- **observable** — `buildObservation` (engine/observe.ts:2702), `get_field_status` (tools/registry/observability.ts:441), `get_crop_guide` (:1480) — source-verified.
- **settled** — `postLedgerEntry` (engine/ledger.ts:141), `scoreFarmRun` (engine/scoring.ts:968), `assertStateInvariants` (engine/state/invariants.ts:115) — source-verified.
- **repeatable** — No fixed-seed dispatcher probe was run (no operator authorization); second-cycle and terminal-state claims are `runtime-probed: NOT RUN`.

## Stage findings

- OS-03 (Low): processing alias scope mismatch.
