# Path: buyer default haircut and collections

Scope: whether a buyer default permanently marks the buyer, reprices future
terms and pays only the recovery share. Docs:
`lat.md/marketing-channels.md#Forward contracts and collections`,
`lat.md/finance.md#Credit and debt`.

## Published constants

In `src/farmbench/engine/marketing-contracts.ts`:

- `BUYER_DEFAULT_HAIRCUT_PCT = 0.5` (`:148`),
- `BUYER_DEFAULT_COLLECTION_RECOVERY_PCT = 0` (`:162`),
- `BUYER_DEFAULT_COLLECTION_DELAY_DAYS = 30` (`:158`),
- `buyerDefaultKey(contractId) = buyer_default:<contractId>` (`:151-153`).

## Settlement path

`settleDueForwardContracts` (`:831`) pays a deferred-pay receivable on its
payment day (`:840-852`):

- `buyerDefaults` is true only when `programsState.applications` contains
  `buyer_default:<contractId>` (`:855-857`),
- the haircut is `round(receivable * 0.5)`; the farm receives the remainder and
  the haircut is debited to `marketing` (`:858-889`),
- on default it also increments `marketSalePaths.defaults`, blacklists the
  buyer, docks counterparty standing by 25, files `BUYER_DEFAULT` /
  `BUYER_DEFAULT_WRITE_OFF` notices, books an optional delayed collection and
  calls `recordDefaultReputation` (`:913-1018`; reputation at
  `src/farmbench/engine/reputation.ts:274`).
- `settleDueCollections` pays scheduled collection items in the evening phase
  (`:323-371`).

## The reachability problem

The `buyer_default:` marker is only ever read
(`marketing-contracts.ts:183`, `:316`, `:856`; `observe-views.ts:1461-1467`)
and cleared by `clearBuyerDefaultMarkers` (`:310-321`) from an appeal. A
repository-wide search finds no writer that appends it. The lat doc states the
same: "no current public workflow writes that marker, so buyer nonpayment is
not yet a reachable end-to-end event"
(`lat.md/marketing-channels.md#Forward contracts and collections`).

Therefore `BUYER_DEFAULT_HAIRCUT_PCT`, the buyer blacklist and the
`BUYER_DEFAULT` notice cannot be exercised, and the expected "permanent
buyer-default haircut" outcome of the strategy cannot happen. A seller walking
away from delivery instead takes the shortfall path (see
`standing-persistence.md`).

This is `findings-and-fixes.md` F1 (medium).

Runtime behaviour not re-probed.
