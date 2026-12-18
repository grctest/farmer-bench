# Stage 6 - Contract settlement: does a defaulting buyer fail to pay?

**Intent (docs).** `lat.md/marketing-channels.md#Forward contracts and collections`: "`settleDueCollections`
collects receivables, with `BUYER_DEFAULT_HAIRCUT_PCT` pricing a permanent default loss at the
published `BUYER_DEFAULT_COLLECTION_RECOVERY_PCT` recovery rate ... `buyerDefaultKey` is read by
deferred-pay settlement when a buyer-default marker is present; no current public workflow writes
that marker, so buyer nonpayment is not yet a reachable end-to-end event. ... Seller shortfalls
book the buyback and crop-sale lien but do not blacklist the buyer or set a buyer-default marker."

## Live wiring (source-verified)

`src/farmbench/engine/market-system.ts#createMarketSystem` (line 548) calls
`settleDueForwardContracts` in the market Night pass, which is part of
`src/farmbench/engine/tick.ts#CANONICAL_SYSTEM_ORDER`. Inside
`src/farmbench/engine/marketing-contracts.ts#settleDueForwardContracts` (832+):

1. Deferred-pay receivables due this evening are paid; if
   `buyerDefaultKey(contract.id)` is in `programsState.applications` (lines 876-883), a
   `BUYER_DEFAULT_HAIRCUT_PCT` (0.5, line 148) haircut is written off (889-912).
2. That same branch appends the buyer to `blacklistedBuyers`, drops `counterpartyStanding` by 25,
   files `BUYER_DEFAULT` / `BUYER_DEFAULT_WRITE_OFF` notices and calls `recordDefaultReputation`
   (936-1037).
3. Open contracts due for delivery settle inventory; a shortfall posts the buyback penalty,
   a payable lien and a `CONTRACT_DEFAULT` notice (1367-1451).
4. **The shortfall branch is the only writer of the `buyer_default:` marker** (lines 1369-1375).
   `buyerDefaultKey` is otherwise used only by the reader (879), the appeal cleaner
   (`clearBuyerDefaultMarkers`, 308-320) and the observation (observe-views.ts 1904-1907).

The doc claim "do not blacklist the buyer or set a buyer-default marker" is false: line 1373
sets exactly that marker.

## Fixed-seed dispatcher probe (`seed 1`)

Setup: opening run, 100 bu corn at the elevator, then
`sign_marketing_contract {crop:'corn', buyer:'spot_elevator', qty:1000, type:'deferred_pay',
deliveryDay:2, paymentDay:3, deliverySlot:'morning'}`, then clock advance to the payment evening.

Observed:

```
contract:            { id: 'FWD-0-1-0001', status: 'defaulted', receivableCents: 0, shortfallQuantity: 900 }
buyerDefaultMarkers: ['buyer_default:FWD-0-1-0001']
blacklistedBuyers:   ['spot_elevator']
counterpartyStanding:{ spot_elevator: 20 }
defaults:            2
spotElevatorReputation: { score: 0, defaults: 2, lastReason: 'forward contract defaulted' }
notices: BUYER_DEFAULT "Buyer spot_elevator defaulted on FWD-0-1-0001; receivable haircut 23000c"
         BUYER_DEFAULT_WRITE_OFF "23000c ... permanently written off"
```

The farm delivered 100 bu of a 1,000 bu contract (its own shortfall), and at the deferred payment it
received only 23,000 of its 46,000-cent receivable. The buyer was blacklisted and its standing cut
for a default the buyer did not commit. The notice names the buyer as the defaulter.

## Answering the question

- **Does a defaulting buyer fail to pay?** There is no modelled buyer non-payment. The deferred
  payment always pays in full or (when the marker exists) at 50%. The only event that creates the
  marker is the seller's shortfall, so "buyer default" is currently a mislabelled seller default.
- **Correctness risk:** because the marker is shared, every shortfall on a deferred-pay contract
  guarantees a 50% write-off of that contract's receivable at payment time, plus a false
  blacklist. This is real cash loss and a real standing loss, not cosmetic (finding F1).

## Fixes

- Stop writing `buyer_defaultKey(contract.id)` from the shortfall branch (use a distinct
  `seller_shortfall:` key, or none - the buyback penalty and lien already price it).
- If buyer non-payment is wanted, model it explicitly (e.g. a seeded buyer payment failure that
  writes the marker), and settle the receivable with an honest `BUYER_DEFAULT` notice.
- Route both writes through `standingKeyForBuyer` (F3).
