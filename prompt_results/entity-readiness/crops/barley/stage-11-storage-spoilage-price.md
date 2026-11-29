# Stage 11 — Storage, rot and price — Fully functional

**Verdict: Fully functional.** All claims below are labelled **source-verified** from direct reads of the current working tree; `runtime-probed: NOT RUN` where a dispatcher path would be needed. Design-map context came from the permitted `lat.md/` implementation docs (committed-artifact), never from `plans/` or `deferred/`.

## Evidence matrix

| Claim | Source symbol | Evidence class | Gate | Notes |
|---|---|---|---|---|
| Bin prep multipliers and mixing share | engine/storage-logistics.ts#BIN_PREP_MULTIPLIER_PREPPED,#BIN_PREP_MULTIPLIER_BAITED,#binMixingSpoilageShare | source-verified | Effective | 0.6/0.45/1.0 prep factors. |
| Wet holding, heating and mycotoxin | engine/storage-logistics.ts#advanceWetHoldingClocks,#siloHeatingRisk; engine/drying.ts#mycotoxinRiskIndex | source-verified | Effective | Index 50 forces sample grade. |
| Nightly quality regrade | engine/crop-quality.ts#advanceStoredCropQuality | source-verified | Effective | Caps cumulative loss at 0.95 and drops zero-qty lots. |
| Storage reaches price | engine/market-sale-paths.ts#settledLotPriceCents; crop-quality.ts#donAdjustedMycotoxinRisk | source-verified | Effective | Warm/wet lot visibly loses the premium. |

## Complete trace

- **exposed** — `TOOL_REGISTRY` (src/farmbench/tools/registry.ts:579), `providerVisibleTools` (:741), `exportToolSchemas` (:807), `availableToolsForState` (:715), `normalizeToolArgKeys` (src/farmbench/tools/registry-types.ts:357), `validateToolArgs` (src/farmbench/runner/tool-validation.ts:43), `invokeTool` (src/farmbench/runner/dispatcher.ts:901) — source-verified.
- **reachable** — `availableToolsForState` (src/farmbench/tools/registry.ts:715) filters by phase, active domain and farm state; tool args are normalized and validated before any handler runs — source-verified.
- **executed** — Night pass calls the storage and dryer helper chain — source-verified.
- **effective** — Engine mutations consume persisted field, stand, lot and ledger truth rather than caller labels — source-verified; runtime-probed NOT RUN.
- **observable** — Storage status and alerts expose holding conditions and next tool — source-verified.
- **settled** — `postLedgerEntry` (src/farmbench/engine/ledger.ts:141), `scoreFarmRun` (src/farmbench/engine/scoring.ts:968), `assertStateInvariants` (src/farmbench/engine/state/invariants.ts:115) — source-verified.
- **repeatable** — No fixed-seed dispatcher probe was run (no operator authorization); a second-season or terminal-state claim is `runtime-probed: NOT RUN` and is not asserted. Source paths for replay guards are listed per stage.
