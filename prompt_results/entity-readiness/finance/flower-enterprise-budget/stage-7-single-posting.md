# Stage 7 - Single posting of cash and receivables

Evidence class: source-verified unless labelled otherwise. Runtime: not re-probed.

## Posting

- Florist settlement posts one balanced entry: debit `cash`, credit `crop_sales` for the
  revenue (`postLedgerEntry`), then re-derives `finance.cashCents` from the ledger.
- Direct/spot flower sales post through `sellSpotLot` once (inventory consumed once,
  `crop_sales` credited once).
- The settlement once-key `year:day:crop` prevents a same-day double settlement, and the
  inventory map consumes the sold bunches.
- `assertStateInvariants` and the ledger balance check run on every validated tick;
  `assertWithholdingReconciled` keeps wage escrow tied to a failed critical task.
- A graded lot is consumed once: the sale primitive removes quantity, and `settleFloristDemand`
  removes takes from the lot.

## Gap

There is no lien check at the florist settlement (FBE-09). Also, the cull downgrade is a
state mutation with no ledger write-down (FBE-10), so the inventory value and the ledger
diverge on the cull portion.

## Evidence matrix

| Claim | Evidence | Class |
| --- | --- | --- |
| One balanced posting per settlement | `#settleFloristDemand` ledger block | source-verified |
| Once-key dedupe | `onceKey` check | source-verified |
| No lien guard | same function | source-verified |
| Cull has no write-down | inventory map | source-verified |

## Verdict

Partially functional: cash posts once, but the lien gate and the cull write-down are missing.
