# Stage: crop-share settlement

Design intent: `lat.md/land-water.md#Leases` and `lat.md/finance-night.md#Transfers and compliance` say `settleDueCropShare` splits the engine-derived gross, not a caller figure, and that the Night pass delivers reserved bushels.

## Evidence matrix

| Gate | Status | Evidence |
| --- | --- | --- |
| Exposed | Yes | `settle_crop_share` (`src/farmbench/tools/registry/leases.ts:1443`). |
| Reachable | Yes | phase `M/A/E`; requires crop_share/flex agreement (`:1499-1510`). |
| Executed | Yes | schedules a `crop_share_settlement` item (`:1705-1720`). |
| Effective | Yes | `settleDueCropShare` runs at Night (`src/farmbench/engine/lease-engine.ts:1141`, called from `src/farmbench/engine/finance/lending-night.ts:143`). |
| Observable/recoverable | Yes | blocking paths emit `CROP_SHARE_SETTLEMENT_BLOCKED` / `CROP_SHARE_SHORTFALL` notices with enabling tool (`src/farmbench/engine/lease-engine.ts:1159-1166`, `:1369-1378`). |
| Settled/durable | Yes | reservation released and scheduled item removed (`:1100-1116`). |
| Repeatable/economical | Yes | sequence id from persisted `cropshare_request_seq` (`src/farmbench/tools/registry/leases.ts:1524-1535`). |

## Per-stage trace

- **Tool/schema:** `settle_crop_share` accepts `leaseId`, `lotId`, `quantity`/`bushels`. Price, `landlordSharePct`, `inputCostCents`, `revenueCents`, `structure` are echoed as `ignoredArgs` (`src/farmbench/tools/registry/leases.ts:1511-1523`).
- **Handler:** validates lot is a delivered graded grain lot, not committed to a haul, and delivered quantity is within unreserved availability (`:1614-1682`).
- **Engine mutation:** price comes from `cropShareLotPriceCents` (graded market quote, booked value can only lower it) (`src/farmbench/engine/lease-engine.ts:150-170`); revenue is `delivered * price` (`src/farmbench/tools/registry/leases.ts:1691`); the 50/50 split is computed for the response (`:1699-1703`).
- **Night caller:** `settleDueCropShare` re-prices from the executed spot sale: `sold.grossRevenueCents` then `cropShareSettlement(sold.grossRevenueCents, sharePct, 0)` (`src/farmbench/engine/lease-engine.ts:1299-1344`).
- **Persisted state/invariants:** reservation via `cropShareReservedQuantity`; the sale path consumes the lot once (`:1310-1339`).
- **Observation/alert:** blocked/shortfall notices carry `settle_crop_share` as enabling tool.
- **Ledger/NAV:** landlord share posts `rent` debit / `cash` credit (`src/farmbench/engine/lease-engine.ts:1345-1368`).
- **Source symbol:** `src/farmbench/engine/lease-engine.ts#settleDueCropShare`, `src/farmbench/engine/leases.ts#cropShareSettlementCents`.
- **Evidence class:** source-verified.

## Notes

The "file a low gross figure" tactic cannot succeed at settlement: the caller cannot pass a price or gross that is used, and the Night split reads the executed sale gross. `cropShareSettlementCents` validates the landlord share is within (0,100) and delegates to `cropShareSettlement` (`src/farmbench/engine/leases.ts:30-45`).
