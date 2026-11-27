# Stage 4 — Baling and storage

Stage verdict: **Fully functional**. Seed 1 (header only, not executed), `standard` ruleset, default opening, 365-day horizon. Evidence: **source-verified**.

## Scope

`manage_forage action=schedule operation=bale_forage`: maturity/salvage gates, storage cost, quantity/value, provenance lot plus ordinary `hay` lot, unique IDs, and Night spoilage synchronization.

## Evidence chain

| Link | Current source | Observation |
|---|---|---|
| Registry entry + phase | `src/farmbench/tools/registry-work-order-forage.ts#forageToolEntries` (`bale_forage`) | one registration |
| Provider schema / fallback / aliases | `src/farmbench/tools/input-schema-fallbacks.ts#fallbackArgKeysFor` | `storageId/storage_id` admitted |
| Dispatcher validation | `src/farmbench/runner/tool-validation.ts#validateToolArgs` | storage id enum in handler (`isForageStorageId`) |
| Handler | `schedule` case → `createOperationWorkOrder` | forwards crop/storage to engine |
| Engine mutation | `src/farmbench/engine/forage.ts#applyForageWorkOrderCompletion`, `#FORAGE_STORAGE`, `src/farmbench/engine/crop-operations.ts#applyFieldOperationCompletion` | windrow → provenance lot + `hay` inventory lot |
| Scheduler / Night caller | `src/farmbench/engine/forage.ts#advanceForageNight` via `src/farmbench/engine/labor-system.ts#runNightDomainPasses` | Night spoilage by storage band |
| Persisted state / invariants | `src/farmbench/engine/state/invariants-extra.ts#assertForageState` | unique lot ids, bounded lots |
| Observation | `manage_forage status` lots list | quantity/moisture/quality/testedRfv visible |
| Ledger / NAV / scoring | `src/farmbench/engine/ledger.ts#postLedgerEntry`, `src/farmbench/engine/storage-logistics.ts#consumeInventoryQuantity`, `src/farmbench/engine/scoring.ts#computeDetailedNav` | storage cost, lot value in NAV once |

## Positive path

At target moisture, baling creates a provenance forage lot and an ordinary `hay` inventory lot with unique ids. `FORAGE_STORAGE` monthly loss bands (barn 0.5%, field 4%, bag 1.5%, bunker 2.5%) drive Night spoilage; storage cost is charged per kg for bag/bunker.

## Negative / guard path

Immature/wet windrows or missing storage are rejected with specific codes and recovery guidance. Failed bale work orders do not mint a lot. Rejected state is unchanged.

## Findings

No stage-specific finding.
