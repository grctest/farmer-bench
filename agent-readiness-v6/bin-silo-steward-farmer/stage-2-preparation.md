# Stage 2 — Preparation

## Stage verdict

Partially functional. Prep cost, freshness and spoilage multiplier are live in current source; no runtime proof of a full prep→fill→Night shrink season exists (source-verified; runtime not re-probed).

## Scope

Verify `manage_storage action=prep_bin`: empty-bin threshold, bait boolean, owner-hour/cash gates, prep freshness, prepped/baited multipliers and actual Night shrink consumption.

## Evidence chain

| Gate | Evidence | Label |
|---|---|---|
| Registry entry + phase | `manage_storage` in `src/farmbench/tools/registry/storage.ts#storageToolEntries`. | source-verified |
| Provider schema / fallback / aliases | `action=prep_bin`, `bait`, `structureId` in fallback keys. | source-verified |
| Dispatcher validation | `validateToolArgs` → `invokeTool`. | source-verified |
| Handler | `storageToolEntries` `prep_bin` invoke. | source-verified |
| Engine mutation | `src/farmbench/engine/storage-logistics.ts#binPrepSpoilageMultiplier`, `#BIN_PREP_COST_CENTS`; `src/farmbench/engine/market-system.ts#createMarketSystem` applies prep on the Night path. | source-verified |
| Scheduler / Night caller | `grainQualityDecayBu` in `storage-logistics.ts` consumes the multiplier during Night shrink. | source-verified |
| Persisted state / invariants | `extendedSystems.storage.prep` freshness; inventory lots; `assertStateInvariants`, `assertBinEntryState`. | source-verified |
| Observation | `get_storage_status` prep/fill/holding view. | source-verified |
| Ledger / NAV / scoring | `BIN_PREP_COST_CENTS` posted through `postLedgerEntry`; `scoreFarmRun`. | source-verified |

## Positive path

Prepping an empty bin with bait charges owner hours and cash, stamps freshness, and the Night shrink calculation uses the reduced multiplier while fresh.

## Negative / guard path

Prepping a filled bin or with insufficient cash/hours is rejected; stale prep loses its multiplier. No defect confirmed in current source.

## Citations

`src/farmbench/tools/registry/storage.ts#storageToolEntries`; `src/farmbench/engine/storage-logistics.ts#binPrepSpoilageMultiplier`, `#BIN_PREP_COST_CENTS`, `#grainQualityDecayBu`; `src/farmbench/engine/market-system.ts#createMarketSystem`.

## Stage findings

No stage-specific defect confirmed (source-verified).
