# Stage 5 — Quarantine and replacement (feed-hazard auditor)

## Stage verdict

**Partially functional.** Safe-lot substitution, TMR reformulation and stored-grain mitigation are live; a physical quarantine/hold/disposal action does not exist.

## Scope

Public recovery path: select a safe lot through `manage_livestock action=feed`, reformulate with `mix_tmr`, or mitigate stored grain with `manage_storage action=dry|aerate`; determine whether a public lot-quarantine/hold/disposal action exists.

## Evidence chain

| Gate | Current source | Label |
|---|---|---|
| Registry entry + phase | `mix_tmr` in `src/farmbench/tools/registry/inputs.ts#inputsToolEntries`; `manage_storage` (phase M/A/E) in `src/farmbench/tools/registry/storage.ts#storageToolEntries`; no quarantine tool in `TOOL_REGISTRY` | source-verified |
| Provider schema / aliases | `manage_storage` actions `estimate`, `prep_bin`, `enter_bin`, `dry`, `dry_batch`, `aerate`, `move` (`storage.ts:809-817`); no `hold`/`quarantine`/`dispose` | source-verified |
| Dispatcher validation | `src/farmbench/runner/dispatcher.ts#invokeTool` rejects unknown action with `VALIDATION_ERROR` listing allowed actions | source-verified |
| Handler | `storage.ts:395-658` calls `dryGrainLot`/`aerateGrainLot` and `withAerationMetadata`; `registry-livestock.ts#feedLivestock` selects a new `inventoryLotId` | source-verified |
| Engine mutation | `dry` lowers lot moisture; `aerate` writes equilibrium moisture metadata; feed writes new `feedLot`/`feedQuality` from the chosen lot id | source-verified |
| Scheduler / Night caller | `src/farmbench/engine/market-system.ts#createMarketSystem` advances wet-holding clocks and applies spoilage to stored lots | source-verified |
| Persisted state / invariants | Inventory lot fields `moisturePct`, `wetHoldingHours`, `wetHoldingLimitHours`, `storageQuality`; `src/farmbench/engine/state/invariants.ts#assertStateInvariants` | source-verified |
| Observation | `src/farmbench/engine/drying.ts#preSaleStorageRiskView` exposes risk; no held-lot identifier is published | source-verified |
| Ledger / NAV / scoring | Drying/aeration post real costs; `src/farmbench/engine/ledger.ts#postLedgerEntry` balances; lot value feeds `src/farmbench/engine/scoring.ts#scoreFarmRun` | source-verified |

## Positive path

An agent can feed a different safe lot (new `feedLotId`), mix a TMR with known feed SKUs, or call `manage_storage action=dry`/`aerate` on the suspect lot to reduce moisture/heating risk; these mutate real inventory and cost cash.

## Negative / guard path

There is no public action to mark a lot held, quarantined or disposed, and `FEED_HAZARD_LOT` is only a notice; the suspect lot remains in inventory and remains feedable/saleable. `manage_storage` rejects unknown actions non-destructively.

## Citations

`src/farmbench/tools/registry/storage.ts#storageToolEntries`, `src/farmbench/tools/registry/inputs.ts#inputsToolEntries`, `src/farmbench/tools/registry/observability.ts#observabilityToolEntries`, `src/farmbench/engine/drying.ts#preSaleStorageRiskView`, `src/farmbench/engine/storage-logistics.ts#advanceWetHoldingClocks`, `src/farmbench/engine/market-system.ts#createMarketSystem`, `src/farmbench/tools/livestock/registry-livestock.ts#feedLivestock`, `src/farmbench/engine/ledger.ts#postLedgerEntry`.

## Evidence labels

All claims source-verified. Runtime not re-probed.

## Stage findings

- FH-77-1 — High — no `manage_feed_safety`/hold/dispose/replace tool or persisted `lot.quarantined` seam; add one and refuse held lots in feed and sale paths.
- FH-77-6 — Medium — `FEED_HAZARD_LOT` notice is not a physical hold; surface held lot ids in observation when the seam is added.
