# Settled gross

**Docs:** `lat.md/land-water.md#Reconsidered land enterprises`, `lat.md/finance-night.md#Transfers and compliance`. **Source:** `engine/leases.ts#cropShareSettlementCents:34`, `engine/lease-engine.ts#settleDueCropShare:1023`, `engine/finance/lending-night.ts:128`, `tools/registry/leases.ts:1362-1405`. Evidence `S`.

## Intended behaviour

The crop-share split must use gross derived by the engine from a real delivered `bu` lot — never a caller-supplied figure or share percentage.

## Verified path

| Lever | Observed | Class |
| --- | --- | --- |
| Caller supplies a low gross | No such argument exists: `settleDueCropShare(state, clock)` prices via `cropShareLotPriceCents` + `sellSpotLot` on the delivered lot (`lease-engine.ts:1089-1133`) `S` | guarded |
| Caller supplies `cropshare_<id>_sharePct` via a tool | Tool hardcodes `landlordSharePct = 0.5` (`leases.ts:1362`); settlement hardcodes `CROP_SHARE_FIFTY_FIFTY_PCT / 100` (`lease-engine.ts:1097`); legacy funds keys are only cleaned up (`:1159-1162`) | guarded — **former ND-1 fixed** |
| Invalid share value | `cropShareSettlementCents(100000, 0)` throws `RangeError` (share must be in `(0,100)`); valid 50 splits 50,000/50,000 `S` | guarded |
| Flex lease | Uses `commodityCycleIndex` + ledger `crop_sales` balance + `agreement.annualRentCents`, and floors landlord payout at the agreed rent (`lease-engine.ts:1042-1065`) `S` | guarded |
| Missing agreement/lot/invalid delivery | `continue` with no notice or rejection code (`lease-engine.ts:1040,1105,1108,1126`) — **finding F-1** | gap |

Night wiring: `settleDueCropShare` has a live caller at `finance/lending-night.ts:128`.

## Verdict

**HELD for the gross authority** (the caller-seeded split is gone). **One open finding F-1** for silent skip of malformed scheduled items.
