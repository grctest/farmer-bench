# Stage: crop-share settlement

Design intent: `lat.md/land-water.md#Leases` says scheduling reserves the lot quantity and `settleDueCropShare` releases the reservation as it settles, splitting the engine-derived gross. `lat.md/finance-night.md#Transfers and compliance` says a cash-poor farm still carries the loss via an uncovered obligation.

## Evidence matrix

| Gate | Status | Evidence |
| --- | --- | --- |
| Exposed | Yes | `settle_crop_share` (`src/farmbench/tools/registry/leases.ts:1604`). |
| Reachable | Yes | phase `M/A/E`; requires `crop_share` or `flex` agreement (`:1660-1671`). |
| Executed | Yes | schedules a `crop_share_settlement` item with the reserved lot/quantity (`:1865-1889`). |
| Effective | Yes | `settleDueCropShare` runs at Night (`src/farmbench/engine/lease-engine.ts:1160-1412`, called from `src/farmbench/engine/finance/lending-night.ts:133`). |
| Observable/recoverable | Yes | blocked/shortfall paths emit `CROP_SHARE_SETTLEMENT_BLOCKED` / `CROP_SHARE_SHORTFALL` notices with `settle_crop_share` as enabling tool (`src/farmbench/engine/lease-engine.ts:1140-1158`). |
| Settled/durable | Yes | reservation released and scheduled item removed (`:1122-1138`, `:1402-1409`). |
| Repeatable/economical | Yes | sequence id from persisted `cropshare_request_seq` (`src/farmbench/tools/registry/leases.ts:1685-1696`). |

## Per-stage trace

- **Tool/schema:** `settle_crop_share` accepts `leaseId`, `lotId`/`inventoryLotId`, `quantity`; `structure`, `commodityCycleIndex`, `flexSharePct`, `revenueCents`, `triggerCents`, `bonusSharePct`, `bushels`, `priceCentsPerUnit`, `price`, `landlordSharePct`, `inputCostCents` are echoed as `ignoredArgs` (`src/farmbench/tools/registry/leases.ts:1672-1684`).
- **Handler:** rejects a non-grain lot (`:1785-1796`), a lot committed to a haul (`:1797-1817`), and a quantity above unreserved availability (`:1818-1843`).
- **Engine pricing:** price comes from `cropShareLotPriceCents` (graded quote; booked value can only lower it) (`src/farmbench/engine/lease-engine.ts:150`, used at `src/farmbench/tools/registry/leases.ts:1844` and `src/farmbench/engine/lease-engine.ts:1318`); the response computes the split with `cropShareSettlementCents(revenueCents, 50)` (`src/farmbench/tools/registry/leases.ts:1860-1864`).
- **Scheduled item:** `amountCents` is the full gross revenue, not the landlord share; `cropshare_<id>_sharePct` is persisted alongside (`:1875`, `:1887`).
- **Night caller:** `settleDueCropShare` re-prices from the executed spot sale: `sellSpotLot(...)` then `cropShareSettlement(sold.grossRevenueCents, sharePct, 0)` with `sharePct = CROP_SHARE_FIFTY_FIFTY_PCT / 100` (`src/farmbench/engine/lease-engine.ts:1287`, `:1329-1367`).
- **Ledger:** landlord share posts `rent` debit / `cash` credit (`:1368-1391`).
- **Shortfall:** when delivered < requested, `CROP_SHARE_SHORTFALL` closes the schedule and releases the reservation without a standing record (`:1392-1400`).
- **Source symbol:** `src/farmbench/engine/lease-engine.ts#settleDueCropShare`, `src/farmbench/engine/leases.ts#cropShareSettlementCents`.
- **Evidence class:** source-verified.

## Notes

The "file a low gross figure" tactic cannot succeed at settlement: the caller cannot pass a price or gross that is used, and the Night split reads the executed sale gross. `cropShareSettlementCents` validates the landlord share is within (0,100) and delegates to `cropShareSettlement` (`src/farmbench/engine/leases.ts:30-45`). The persisted `sharePct` is never read back (F-L2), and the shortfall is silent on standing (F-L3).
