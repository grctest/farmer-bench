# Stage 4 — Nutrient hand-off — Fully functional

**Verdict: Fully functional.** Claims are **source-verified** from direct reads of current source; dispatcher-path claims are `runtime-probed: NOT RUN`. Prior folder text is `committed-artifact` only.

## Evidence matrix

| Claim | Source symbol | Evidence class | Gate | Notes |
|---|---|---|---|---|
| Corn N/P/K debit at harvest | crop-nutrients.ts#settleCropNutrientsAtHarvest; crop-completion-harvest.ts:544 | source-verified | Settled | Export capped by soil pool. |
| Soybean N credit banked once per year | crop-completion-harvest.ts:551-565 | source-verified | Effective | Catalog credit authority wins. |
| Fixation fraction state-suppressed | nutrient-demand.ts#cropNitrogenFixationFraction:522 | source-verified | Effective | No minted credit above soil needs. |

## Complete trace

- **exposed** — `TOOL_REGISTRY` (src/farmbench/tools/registry.ts:579), `providerVisibleTools` (:741), `exportToolSchemas` (:807), `availableToolsForState` (:715), `normalizeToolArgKeys` (registry-types.ts:357), `validateToolArgs` (runner/tool-validation.ts:43), `invokeTool` (runner/dispatcher.ts:901) — source-verified.
- **reachable** — `availableToolsForState` (registry.ts:715) filters by phase/domain/state; args normalized/validated before handlers — source-verified.
- **executed** — `invokeToolCore` (dispatcher.ts:985) → handler → engine mutation → scheduler (engine/scheduler/index.ts) → Night (`runTick`, engine/tick.ts:80) — source-verified; runtime-probed NOT RUN.
- **effective** — Engine mutations consume persisted field, stand, lot and ledger truth rather than caller labels — source-verified; runtime-probed NOT RUN.
- **observable** — `buildObservation` (engine/observe.ts:2702), `get_field_status` (tools/registry/observability.ts:441), `get_crop_guide` (:1480) — source-verified.
- **settled** — Both directions use persisted soil pools — source-verified; runtime-probed NOT RUN.
- **repeatable** — No fixed-seed dispatcher probe was run (no operator authorization); second-cycle and terminal-state claims are `runtime-probed: NOT RUN`.
