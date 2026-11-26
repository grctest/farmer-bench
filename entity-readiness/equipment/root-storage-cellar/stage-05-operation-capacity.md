# Stage 5 — Operation and capacity

Verdict: **Partially functional.** Weight-conserving cwt accounting, capacity refusal and a live Night shrink exist, but two independent Night shrink writers act on the same root lot and the advertised `storageOverflowBu` signal has no live caller.

## Evidence matrix

| Claim | Evidence | Class |
|---|---|---|
| `rootOccupancyCwt` excludes in-flight lot; fill checks `lotCwt > availableCwt` | `src/farmbench/tools/registry/storage.ts:1441-1457`; `src/farmbench/engine/storage-logistics.ts:86-103` | source-verified |
| Overfill returns `CAPACITY_EXCEEDED` without state change | `storage.ts:1446-1457` | source-verified |
| Night shrink removes real `quantity` and `valueCents`, quantized with `Math.round` | `src/farmbench/engine/crop-quality.ts:501-510` | source-verified |
| Second Night shrink writer for root units via `binSpoilageLossByUnit` | `src/farmbench/engine/market-system.ts:293-373`; `src/farmbench/engine/drying.ts:236-257,246-258` | source-verified |
| `failedStorageSpoilageFactor` multiplies the market Night shrink | `market-system.ts:306-308`; `src/farmbench/engine/infrastructure-assets.ts:306-311` | source-verified |
| `storageOverflowBu` has no engine/tool caller (only public-barrel exports) | `grep`: `storage-logistics.ts:404,539`; `src/farmbench/public/engine.ts:853`, `engine-markets.ts:74` | source-verified |
| `consumeInventoryQuantity` is the single-writer decrement for settlement | `storage-logistics.ts:339-370`; `market-system.ts` sale paths | source-verified |
| Invariant checks occupancy ≤ capacity and unit agreement each tick | `src/farmbench/engine/state/invariants.ts:427-439` | source-verified |

## Full trace

- **Public tool / action + exact schema.** `store_root_crop` (`storage.ts:1330`), `manage_storage action='move'|'dry'|'aerate'|'prep_bin'|'enter_bin'` (`storage.ts:1014-1041`), `store_grain` (`storage.ts:1047`). Root moves route through `rootMoveResult` (`:154-223`).
- **Registration / availability predicate.** `storageToolEntries` → `TOOL_REGISTRY`; phase M/A/E; no state predicate.
- **Handler.** Fill is synchronous: capacity computed from persisted `structure.capacity`/`capacityUnit` (`:1437-1457`); `rootMoveResult` returns `UNSAFE_STORAGE` with `capacityShortfallCwt` on overfill (`:185-200`). No work order binds loading labor; `BIN_PREP_OWNER_HOURS` applies only to `prep_bin` on bushel bins (`storage.ts:288-346`).
- **Engine mutation.** `storageStructureId` assignment; Night quantity/value shrink in two places (agronomy and market-system).
- **Scheduler / Night caller.** `agronomy.ts:1363-1366` (storability shrink) and `market-system.ts:254-377` (bin/mixing/failed-asset shrink) both run on night ticks in `runTick`'s canonical order (`engine/tick.ts:26,80`).
- **Persisted state + invariants.** `InventoryLotState.quantity`, `.valueCents`, `.storageQuality.storageLossPct`; `assertStorageAssignments` (`invariants.ts:370-440`).
- **Observation / alert.** `get_storage_status` grain-only; `StorageObservation` reports used/free per structure (`observe-views.ts:293-306`) but no cwt-normalized occupancy across mixed units and no root loss alert.
- **Ledger / NAV settlement.** Shrink changes lot `valueCents` directly; `shrinkageCents` is accumulated in market-system (`:263,354`) but is not posted as a ledger entry.
- **Exact source symbols.** `tools/registry/storage.ts#store_root_crop`, `#rootMoveResult`, `#storageToolEntries`; `engine/storage-logistics.ts#rootOccupancyCwt`, `#storageCapacityAvailable`, `#storageOverflowBu`, `#consumeInventoryQuantity`; `engine/crop-quality.ts#advanceStoredCropQuality`; `engine/market-system.ts#grainNightShrinkLoss` caller; `engine/drying.ts#grainNightShrinkLoss`; `engine/state/invariants.ts#assertStorageAssignments`.

## Gaps

- **RSC-06 (High):** two nightly shrink writers stack on the same stored root lot — `advanceStoredCropQuality` scales by cumulative storability loss, then `grainNightShrinkLoss` removes another ~0.1%/day × prep multiplier, each reducing quantity and value. Fix: designate one root-loss authority and have the other skip root-unit lots.
- **RSC-08 (Medium):** `storageOverflowBu` is an advertised bushel-denominated overflow signal with no live caller; root overfill is enforced by cwt math instead. Fix: wire it into the root fill result as a derived field or scope the doc to grain.
- Idempotency of a draw is dispatcher-level (`callId` + content hash in `runner/dispatcher.ts`), not root-specific; no synchronous `draw_root_crop` tool exists, so drawing roots is only possible via generic sale consumption.
