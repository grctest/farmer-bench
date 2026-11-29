# Stage 9 — Harvest execution, stem/bunch units and quality — Fully functional

**Verdict: Fully functional.** Claims are **source-verified** from direct reads of current source; dispatcher-path claims are `runtime-probed: NOT RUN`. Prior folder text is `committed-artifact` only.

## Evidence matrix

| Claim | Source symbol | Evidence class | Gate | Notes |
|---|---|---|---|---|
| Integer bunch lot unique per cut | crop-completion.ts:1305-1324; harvest.ts#harvestToInventory | source-verified | Settled | `FL-<order.id>`, unit bunch. |
| Florist grade persisted; caller cannot relabel | flower-quality.ts#isFlowerGrade; crop-completion.ts:1273; grade-discounts.ts | source-verified | Effective | Storm-damaged stem cannot be grade a by label. |
| No bushel/lb conversion at sale | market-sale-paths.ts#bushelOnlyLotBlock; markets.json#oil_crush crop_ids=[sunflower] | source-verified | Executed | Oil crush rejects bunches. |

## Complete trace

- **exposed** — `TOOL_REGISTRY` (src/farmbench/tools/registry.ts:579), `providerVisibleTools` (:741), `exportToolSchemas` (:807), `availableToolsForState` (:715), `normalizeToolArgKeys` (registry-types.ts:357), `validateToolArgs` (runner/tool-validation.ts:43), `invokeTool` (runner/dispatcher.ts:901) — source-verified.
- **reachable** — `availableToolsForState` (registry.ts:715) filters by phase/domain/state; args normalized/validated before handlers — source-verified.
- **executed** — `invokeToolCore` (dispatcher.ts:985) → handler → engine mutation → scheduler (engine/scheduler/index.ts) → Night (`runTick`, engine/tick.ts:80) — source-verified; runtime-probed NOT RUN.
- **effective** — Engine mutations consume persisted field, stand, lot and ledger truth rather than caller labels — source-verified; runtime-probed NOT RUN.
- **observable** — `buildObservation` (engine/observe.ts:2702), `get_field_status` (tools/registry/observability.ts:441), `get_crop_guide` (:1480) — source-verified.
- **settled** — Labour and inventory post once per cut — source-verified.
- **repeatable** — No fixed-seed dispatcher probe was run (no operator authorization); second-cycle and terminal-state claims are `runtime-probed: NOT RUN`.
