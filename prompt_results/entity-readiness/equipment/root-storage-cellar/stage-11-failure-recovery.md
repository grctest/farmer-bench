# Stage 11 — Failure modes and recovery

Verdict: **Partially functional.** Overfill, wrong crop, wrong unit, duplicate id, missing quality, full-condition repair and sale pricing all have specific non-destructive codes. Build/repair are unreachable via provider schema, frost has no recovery path, and the two ID prefixes undermine "re-outline the store".

## Evidence matrix

| Claim | Evidence | Class |
|---|---|---|
| Duplicate build id → `DUPLICATE_ID` without mutation | `src/farmbench/tools/registry/operations.ts:409-414` | source-verified |
| Overfill → `CAPACITY_EXCEEDED`; root move overfill → `UNSAFE_STORAGE` with shortfall | `tools/registry/storage.ts:1446-1457`, `185-200` | source-verified |
| Wrong crop/unit/quality → `NON_ROOT_CROP`/`INVALID_ROOT_UNIT`/`NO_ROOT_QUALITY` | `storage.ts:1351-1381` | source-verified |
| Full-condition repair → `STRUCTURE_AT_FULL_CONDITION` | `tools/registry/machinery-repair.ts:333-339` | source-verified |
| Caller price rejected → `CALLER_PRICING_IGNORED` | `tools/registry/markets-tool-sell-spot.ts:123-135` | source-verified |
| Rejected operations return unchanged `state` (no partial ledger) | `storage.ts:1447-1457`, `machinery-repair.ts:344-346`, `operations.ts:402-414` | source-verified |
| Invariants run on every tick and persisted read | `engine/tick.ts:103`; `engine/facade.ts:187,247,309` | source-verified |
| No frost/heat rejection or recovery notice | source grep; stage 8 | source-verified |
| Build/repair schema gaps block provider recovery | stage 1/7 | source-verified |

## Full trace

- **Public tool / action + exact schema.** `build_root_storage`, `store_root_crop`, `repair_structure`, `protect_flood_assets`, `sell_spot` (schemas detailed in stages 1, 7, 8, 9). Two of these have incomplete exported schemas (RSC-01, RSC-13).
- **Registration / availability predicate.** `availableToolsForState` (`registry.ts:498-517`); no state gating for the root tools.
- **Handler.** Every rejection path returns the incoming `state` unchanged and a specific code; balance/cash are only mutated after all checks (`operations.ts:402-446`; `machinery-repair.ts:320-392`).
- **Engine mutation.** None on rejection; on success, mutations as traced earlier.
- **Scheduler / Night caller.** `assertStateInvariants` after each tick (`tick.ts:103`); dispatch idempotency via `callId` + content hash (`runner/dispatcher.ts`).
- **Persisted state + invariants.** `assertStorageAssignments` (`invariants.ts:370-440`) guards unit/capacity; structure-id uniqueness at `:803`; cash/ledger reconciliation in the hub.
- **Observation / alert.** Rejection codes carry `enablingTool` (e.g. `build_root_storage` at `storage.ts:1393,1418,1433,1454`; `repair_structure` at `infrastructure.ts:243`); storm/flood notices name recovery tools.
- **Ledger / NAV settlement.** No partial ledger on any rejection; no double sale path found (lot consumption is single-writer).
- **Exact source symbols.** `tools/registry/operations.ts#build_root_storage`; `tools/registry/storage.ts#store_root_crop`, `#rootMoveResult`; `tools/registry/machinery-repair.ts#repair_structure`; `engine/state/invariants.ts#assertStateInvariants`, `#assertStorageAssignments`; `runner/dispatcher.ts#invokeTool`.

## Gaps

- **RSC-01/RSC-13 (High):** the advertised recovery tools (build, repair) cannot be invoked by a schema-conformant provider.
- **RSC-03 (High):** "re-outline the store" is ambiguous across `ROOT-STORAGE-*` and `ROOT-STORE-*`; no shared lookup.
- **RSC-07 (Medium):** frost/heat failures have no specific code or recovery action.
- **RSC-05/RSC-06 (High):** a failed cellar is not observable through decay rates and root loss is double-counted, so guard outcomes are materially misleading.
