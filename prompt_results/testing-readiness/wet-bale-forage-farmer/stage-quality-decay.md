# Stage: quality decay

Design intent: `lat.md/crops.md#Forage enterprise` and `lat.md/crop-operations.md#Hauling and storage` say stored quality is one persisted record per lot and every outlet prices that record. The prompt asks that `advanceForageNight` downgrades the lot from persisted moisture and storage type, and that analogous stored lots decay on the same clock.

## Evidence matrix

| Gate | Status | Evidence |
| --- | --- | --- |
| Exposed | Yes | lot `qualityPct`, `heatingRisk`, `unsaleable` are returned by `manage_forage` status. |
| Reachable | Yes | Night always runs for stored lots. |
| Executed | Yes | `qualityPct = max(30, qualityPct - (roll < dailyLossRate ? 1 : 0) - (heating ? 2 : 0))` (`src/farmbench/engine/forage.ts:798-804`). |
| Effective | Partial | heating is unreachable (F-L1); the 1-point roll is ~0.13%/day at field rate; the lot `qualityPct` is not read by NAV or sale. |
| Observable/recoverable | Yes | the lot record and status show the lower quality; the lab test bases RFV on it (`:818`). |
| Settled/durable | Yes | persisted on the forage lot. |
| Repeatable/economical | Partial | economic quality is carried by `advanceStoredCropQuality`, not this field (F-L3). |

## Per-stage trace

- **Forage Night:** the roll uses the same `dailyLossRate` as the physical loss (`:705-711`, `:802`), so field lots downgrade 8x more often than barn lots, but still rarely.
- **Analogous grain/produce clock:** `advanceStoredCropQuality` prices `storageLossPct` from the persisted `storageQuality` record, downgrades `grade`, and applies the value/quantity keep factor (`src/farmbench/engine/crop-quality.ts:1218-1365`); it is called from agronomy (`src/farmbench/engine/agronomy.ts:2150`).
- **Forage lot coordination:** `nightlySpoilageOwned: true` stops the physical double loss but still writes `storageLossPct` and grade (`crop-quality.ts:1353-1365`).
- **Sale pricing:** `sell_forage` reads `storageLossPct` as a spoilage share and the effective grade (`src/farmbench/tools/registry/markets.ts:790-805`).
- **Ledger/NAV:** `qualityPct` has no direct NAV or price consumer; `storageLossPct` and grade do.
- **Source symbol:** `src/farmbench/engine/forage.ts#advanceForageNight`; `src/farmbench/engine/crop-quality.ts#advanceStoredCropQuality`.
- **Evidence class:** source-verified.

## Notes

The prompt's "quality downgrade" is delivered, but by two records: the forage lot's own `qualityPct` (near-inert) and the shared storage-quality record (economically live). See F-L3.
