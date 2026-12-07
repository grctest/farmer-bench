# Stage 6 — Lot IDs and no bushel fallback

Fixed setup: seed 42, ruleset `realism_v1`, opening "standard diversified farm", 365 days, runtime **not re-probed**.

Goal: `consumeInventoryQuantity` and postharvest lot minting; a zone cut lot cannot be sold or consumed as a grain lot; duplicate lot ids are rejected; field rollup keeps provenance.

## Evidence matrix

| Gate | Status | Evidence | Class |
|---|---|---|---|
| Exposed | Yes | sale through `src/farmbench/tools/registry/market-channels.ts#marketChannelsToolEntries` and `src/farmbench/tools/registry/markets.ts#marketsToolEntries` | source-verified |
| Reachable | Yes | `florist_direct` accepts florist grades in bunches; `flower_cull` accepts cull bunches (`lat.md/flowers.md`, catalog `markets.json`) | source-verified |
| Executed | Yes | `consumeInventoryQuantity` (`src/farmbench/engine/storage-logistics.ts:864`) and `processHarvestLot` (`src/farmbench/engine/postharvest.ts:433`) | source-verified |
| Effective | Yes | lot unit is `bunch`; `isRootWeightUnit` (`storage-logistics.ts:137`) does not treat a bunch as a root-weight unit | source-verified |
| Observable/recoverable | Yes | bushel-only paths reject a bunch lot rather than reinterpret it (`sellSpotLot` shared gate, `lat.md/flowers.md`) | source-verified |
| Settled/durable | Yes | settlement through `src/farmbench/engine/market-sale-paths.ts#settledLotPriceCents` (line 474) | source-verified |
| Repeatable/economical | Yes | unique `-cutN` lot id per zone cut | source-verified |

## Stage trace

- Tool/action: `sell_direct` / `sell_product` / market-channel tools.
- Handler: `marketsToolEntries`, `marketChannelsToolEntries`.
- Engine mutation: inventory quantity reduction via `consumeInventoryQuantity`; postharvest mints `*-GRADED` ids.
- Scheduler/Night: n/a for direct sale.
- Persisted state/invariants: lot id uniqueness is checked by the invariant hub (`src/farmbench/engine/state/invariants.ts:117`) across id collections.
- Observation/alert: sale refusal codes.
- Ledger/NAV: `postLedgerEntry` (`src/farmbench/engine/ledger.ts:147`); `detailedNavSync` (`src/farmbench/engine/state/nav.ts:78`).

## Notes

`fieldRollupCropId` (`crop-zones.ts:1270`) returns `null` for heterogeneous zone crops, and `isHeterogeneousField` (`1286`) then forces zone tools, so distinct zone stands are not collapsed into one field crop. Each zone cut carries `zoneId` and `cutNumber` on the lot (`crop-zones.ts:1156-1160`), preserving provenance through rollup.

**Result: functional.**
