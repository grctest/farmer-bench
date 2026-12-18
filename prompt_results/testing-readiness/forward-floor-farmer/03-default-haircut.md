# 03 - Default haircut

## Intent (docs)

- `lat.md/marketing-channels.md#Forward contracts and collections`: `BUYER_DEFAULT_HAIRCUT_PCT`
  prices a permanent default loss at the published recovery rate; `buyerDefaultKey` is read
  by deferred-pay settlement when a buyer-default marker is present. The doc also records
  that "no current public workflow writes that marker, so buyer nonpayment is not yet a
  reachable end-to-end event".
- `lat.md/enterprise-economics.md#Options and negotiation`: counterparty standing prices
  terms.
- `lat.md/finance.md#Credit and debt`: defaults persist a rating band and lender standing.

## Source truth

Constants (`src/farmbench/engine/marketing-contracts.ts`):

- `BUYER_DEFAULT_HAIRCUT_PCT = 0.5` (line 148);
- `BUYER_DEFAULT_COLLECTION_RECOVERY_PCT = 0` (line 163);
- `buyerDefaultKey(contractId) = 'buyer_default:<contractId>'` (lines 151-153).

Reader - deferred-pay settlement (lines 863-1039):

- on the payment day, for a contract with `receivableCents > 0`,
  `buyerDefaults = applications.includes(buyerDefaultKey(contract.id))`;
- if true: `haircut = round(receivable * 0.5)`, cash is debited only the remainder, the
  receivable is cleared, the buyer is blacklisted, buyer standing drops 25, a reputation
  default is recorded and `BUYER_DEFAULT`/write-off notices are filed.

Writer - forward delivery shortfall (lines 1326-1377):

- `shortfallQuantity` is the **seller's** undelivered quantity;
- if `shortfallQuantity > 0`, the code appends `buyerDefaultKey(contract.id)` to
  `programsState.applications` (lines 1367-1377), alongside the buyback penalty paid by
  the farm and a payable lien.

There is no other writer: a repository-wide search finds the key only in these read/write
sites plus `observe-views.ts` (display) and `market-channels.ts` (appeal clears it).

## Assessment

This is inverted. A farm shortfall on its own forward contract marks the **buyer** as a
defaulter. At deferred-payment time the farm then loses 50% of its own receivable, and the
buyer - who did nothing wrong - is blacklisted, docked 25 standing and charged a
reputation default. It also means a genuine buyer nonpayment has no writer at all, so the
only way the "buyer default" machinery fires is the seller's default (P32-F1, High).

## Runtime probe

```
BUYER_DEFAULT_HAIRCUT_PCT: 0.5
BUYER_DEFAULT_COLLECTION_RECOVERY_PCT: 0
buyerDefaultKey(FWD-1): buyer_default:FWD-1
clearBuyerDefaultMarkers for Acme: ["buyer_default:FWD-2","safety_inspection_done:X"]
```

The last line confirms the marker is contract-scoped and the appeal clears only that buyer's
contracts.
