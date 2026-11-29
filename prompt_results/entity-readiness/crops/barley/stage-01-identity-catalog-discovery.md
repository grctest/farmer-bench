# Stage 1 — Identity, catalog and discovery — Fully functional

**Verdict: Fully functional.** All claims below are labelled **source-verified** from direct reads of the current working tree; `runtime-probed: NOT RUN` where a dispatcher path would be needed. Design-map context came from the permitted `lat.md/` implementation docs (committed-artifact), never from `plans/` or `deferred/`.

## Evidence matrix

| Claim | Source symbol | Evidence class | Gate | Notes |
|---|---|---|---|---|
| `barley` resolves through `loadCropCatalog`/`findCropDefinition` | src/farmbench/catalog/crops.ts#loadCropCatalog; catalog/data/crops/barley.json | source-verified | Exposed | `get_crop_guide` at observability.ts:1480 reads catalog crops. |
| `CROP_IDS` includes barley | catalog/schemas.ts:43-61 | source-verified | Exposed | Frozen tuple feeds `CropIdSchema`. |
| 90 lb/ac seed and 0.85 stand load | barley.json planting; catalog/seed-populations.ts:111-115 | source-verified | Reachable | fs25 265 L/ha provenance is `fs25_reference`, not canonical population. |
| `malting_barley` programme resolves | engine/specialty-contracts.ts:689-700 | source-verified | Effective | Live terms, not catalog text. |
| Grain profile 16–20/12.5–13/12–13/48 lb/15% | catalog/data/grain-handling.json#barley | source-verified | Observable | Consumed by harvest/drydown paths. |

## Complete trace

- **exposed** — `TOOL_REGISTRY` (src/farmbench/tools/registry.ts:579), `providerVisibleTools` (:741), `exportToolSchemas` (:807), `availableToolsForState` (:715), `normalizeToolArgKeys` (src/farmbench/tools/registry-types.ts:357), `validateToolArgs` (src/farmbench/runner/tool-validation.ts:43), `invokeTool` (src/farmbench/runner/dispatcher.ts:901) — source-verified.
- **reachable** — `get_crop_guide` and `get_field_status` are phase `*` and provider-visible; crop id comes from the catalog, never caller economics — source-verified.
- **executed** — `invokeToolCore` (dispatcher.ts:985) → tool handler → engine mutation → scheduler (`createSchedulerSystem`, src/farmbench/engine/scheduler/index.ts) → Night (`runTick`, src/farmbench/engine/tick.ts:80) — source-verified; runtime-probed NOT RUN.
- **effective** — Catalog flags `stubble_crop`, `storage_sensitive`, `straw_yielding` are read by `crop-completion-harvest.ts:1260` and `MULCH_BONUS_CROPS` (`timing-curves.ts:1066` → `crop-completion.ts:834`) — source-verified.
- **observable** — `buildObservation` (src/farmbench/engine/observe.ts:2702), `get_field_status` (src/farmbench/tools/registry/observability.ts:441), `get_crop_guide` (:1480) — source-verified.
- **settled** — `postLedgerEntry` (src/farmbench/engine/ledger.ts:141), `scoreFarmRun` (src/farmbench/engine/scoring.ts:968), `assertStateInvariants` (src/farmbench/engine/state/invariants.ts:115) — source-verified.
- **repeatable** — No fixed-seed dispatcher probe was run (no operator authorization); a second-season or terminal-state claim is `runtime-probed: NOT RUN` and is not asserted. Source paths for replay guards are listed per stage.

## Stage findings

- F-BAR-01 (Low): citation drift in the prompt, not a dead mechanic.
