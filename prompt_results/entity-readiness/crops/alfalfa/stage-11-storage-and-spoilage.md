# Stage 11 — Storage and spoilage — Partially functional

**Verdict: Partially functional.** Claims are **source-verified** from direct reads of the current tree; dispatcher-path claims are `runtime-probed: NOT RUN`. Design-map context is a `committed-artifact`, never `plans/` or `deferred/`.

## Evidence matrix

| Claim | Source symbol | Evidence class | Gate | Notes |
|---|---|---|---|---|
| Optional forage storage with combustion risk | forage.ts#FORAGE_STORAGE,#advanceForageNight:408-540 | source-verified | Executed | 0.5%/mo under roof, 4% field stack, 1.5% bag; nightly combustion draw. |
| Standard hay completion has no severe-moisture refusal | crop-quality.ts:857-885; harvest.ts#harvestToInventory | source-verified | Effective | Moisture only reduces storability. |
| Spoilage reaches price | market-sale-paths.ts#settledLotPriceCents | source-verified | Effective | Persisted grade drives cash. |

## Complete trace

- **exposed** — `TOOL_REGISTRY` (src/farmbench/tools/registry.ts:579), `providerVisibleTools` (:741), `exportToolSchemas` (:807), `availableToolsForState` (:715), `normalizeToolArgKeys` (src/farmbench/tools/registry-types.ts:357), `validateToolArgs` (src/farmbench/runner/tool-validation.ts:43), `invokeTool` (src/farmbench/runner/dispatcher.ts:901) — source-verified.
- **reachable** — `availableToolsForState` (registry.ts:715) filters by phase/domain/state; args are normalized and validated before the handler runs — source-verified.
- **executed** — Hard gate reachable only via `manage_forage` — source-verified.
- **effective** — Engine mutations consume persisted field, stand, lot and ledger truth rather than caller labels — source-verified; runtime-probed NOT RUN.
- **observable** — `buildObservation` (engine/observe.ts:2702), `get_field_status` (tools/registry/observability.ts:441), `get_crop_guide` (:1480) — source-verified.
- **settled** — `postLedgerEntry` (engine/ledger.ts:141), `scoreFarmRun` (engine/scoring.ts:968), `assertStateInvariants` (engine/state/invariants.ts:115) — source-verified.
- **repeatable** — No fixed-seed dispatcher probe was run (no operator authorization); second-cycle and terminal-state claims are `runtime-probed: NOT RUN`.

## Stage findings

- AF-04 (Medium): wet bale at 23% can still mint a lot on the standard path.
