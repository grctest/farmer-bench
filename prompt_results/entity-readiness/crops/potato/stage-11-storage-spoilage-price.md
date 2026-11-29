# Stage 11 — Storage and spoilage — Fully functional

**Verdict: Fully functional.** All claims below are labelled **source-verified** from direct reads of the current working tree; `runtime-probed: NOT RUN` where a dispatcher path would be needed. Design-map context came from the permitted `lat.md/` implementation docs (committed-artifact), never from `plans/` or `deferred/`.

## Evidence matrix

| Claim | Source symbol | Evidence class | Gate | Notes |
|---|---|---|---|---|
| Cellar/cure clock and storability | crop-quality.ts#potatoCureOutcome; tools/registry/storage.ts#storageToolEntries (`store_root_crop`) | source-verified | Executed | Cure record required before placement. |
| Nightly root decay and regrade | crop-quality.ts#advanceStoredCropQuality | source-verified | Effective | Caps loss at 0.95. |
| Spoilage reaches price | market-sale-paths.ts#settledLotPriceCents | source-verified | Effective | Persisted grade drives cash. |

## Complete trace

- **exposed** — `TOOL_REGISTRY` (src/farmbench/tools/registry.ts:579), `providerVisibleTools` (:741), `exportToolSchemas` (:807), `availableToolsForState` (:715), `normalizeToolArgKeys` (src/farmbench/tools/registry-types.ts:357), `validateToolArgs` (src/farmbench/runner/tool-validation.ts:43), `invokeTool` (src/farmbench/runner/dispatcher.ts:901) — source-verified.
- **reachable** — `availableToolsForState` (src/farmbench/tools/registry.ts:715) filters by phase, active domain and farm state; tool args are normalized and validated before any handler runs — source-verified.
- **executed** — Decay runs at Night, not at tool call — source-verified.
- **effective** — Warm/wet holding loses US No.1 — source-verified.
- **observable** — `buildObservation` (src/farmbench/engine/observe.ts:2702), `get_field_status` (src/farmbench/tools/registry/observability.ts:441), `get_crop_guide` (:1480) — source-verified.
- **settled** — `postLedgerEntry` (src/farmbench/engine/ledger.ts:141), `scoreFarmRun` (src/farmbench/engine/scoring.ts:968), `assertStateInvariants` (src/farmbench/engine/state/invariants.ts:115) — source-verified.
- **repeatable** — No fixed-seed dispatcher probe was run (no operator authorization); a second-season or terminal-state claim is `runtime-probed: NOT RUN` and is not asserted. Source paths for replay guards are listed per stage.

## Stage findings

- F-POT-02 (Medium): cure band mismatch.
