# Stage 5 — Cure and store

Stage verdict: **Partially functional**. Seed 1 (header only, not executed), `standard` ruleset, default opening, 365-day horizon. Evidence: **source-verified**.

## Scope

Optional `build_root_storage`, then `store_root_crop`: `handling_class=root`, curing/storability fields, weight-capacity conversion, structure cost, Night `advanceStoredCropQuality`, and that `manage_storage prep_bin` is a bushel-bin action, not root preparation.

## Evidence chain

| Link | Current source | Observation |
|---|---|---|
| Registry entry + phase | `src/farmbench/tools/registry/operations.ts` (`build_root_storage`), `src/farmbench/tools/registry/storage.ts#storageToolEntries` (`store_root_crop`, `manage_storage`) | root tools registered once |
| Provider schema / fallback / aliases | `src/farmbench/tools/input-schema-fallbacks.ts#fallbackArgKeysFor` | `lotId`, `structureId`, `capacity`, `capacityUnit`, `unit` admitted |
| Dispatcher validation | `src/farmbench/runner/tool-validation.ts#validateToolArgs` | typed validation |
| Handler | `store_root_crop` invoke | catalog profile `handling_class === 'root'` gate; structure auto-create via `findOrCreateRootStructure` |
| Engine mutation | `src/farmbench/engine/storage-logistics.ts#rootQuantityCwt`, `#rootOccupancyCwt`, `#rootQuantityFromCwt`, `src/farmbench/engine/crop-quality.ts#advanceStoredCropQuality` | weight-unit capacity, Night shrink/regrade |
| Scheduler / Night caller | `src/farmbench/engine/agronomy.ts` (`advanceStoredCropQuality` on Night completions), `src/farmbench/engine/market-system.ts` (second Night shrink path consuming `storageLossPct`) | confirmed Night call sites |
| Persisted state / invariants | `src/farmbench/engine/state/invariants.ts#assertStateInvariants` | structure capacity/unit checked |
| Observation | `get_observation`/storage reads | stored lots and quality visible |
| Ledger / NAV / scoring | `src/farmbench/engine/ledger.ts#postLedgerEntry`, `src/farmbench/engine/scoring.ts#computeDetailedNav` | structure cost and lot value once |

## Positive path

`store_root_crop` rejects non-root profiles, non-root units, missing storability records, and capacity overflows; it converts cwt/t/short-ton consistently via `rootQuantityCwt`/`rootOccupancyCwt`. `manage_storage prep_bin` rejects non-bushel structures, so grain drying/bin prep is not applied to root lots. Night decay reduces quantity/value and regrades via `advanceStoredCropQuality` and the market system.

## Negative / guard path

`NON_ROOT_CROP`, `INVALID_ROOT_UNIT`, `NO_ROOT_QUALITY`, `CAPACITY_EXCEEDED`, `INVALID_ROOT_STRUCTURE` all name enabling tools and leave state consistent.

## Findings

- **F24-01 (Medium):** the catalog `short_term_holding_hours` for root profiles is used only by `src/farmbench/engine/crop-quality.ts#rootHoldingDays` to derive sugar-beet curing days; no holding-window warning is emitted when a stored root lot exceeds its catalog window. Fix: add a holding-window alert in `advanceStoredCropQuality`/`store_root_crop` derived from `grain-handling.json` profiles.
