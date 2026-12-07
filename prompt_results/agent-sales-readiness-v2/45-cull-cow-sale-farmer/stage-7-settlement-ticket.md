# Stage 7 — Settlement ticket

Trace the cash posting and herd-state mutation when the cull leaves the farm.

## Evidence matrix

| Item | Symbol (file:line) | Class | Result |
|---|---|---|---|
| Head/value removal | `livestock-value.ts#removeHeadAndValue` at registry-livestock.ts:2875-2878 | source-verified | Works |
| Cash posting | `postLedgerEntry` 2921-2929; cash debit 2903-2915 | source-verified | Works |
| Book-value entries | `livestockSaleBookValueEntries` 2917-2919 | source-verified | Works |
| Mortality write-off | `livestockWriteOffEntries` 2919 | source-verified | Works |
| Cash balance refresh | `accountBalanceCents(ledger,'cash')` 2947-2950 | source-verified | Works |
| Buyer standing | `recordSaleReputation(...,'livestock_buyer',...)` 2943-2955 | source-verified | Works |
| Movement record | `appendHerdMovement` 2881-2894 | source-verified | Works |

## Trace

Proceeds = engine price × head, less commission, times the transport multiplier. The ledger debits cash and credits livestock_sales, offsets removed book value, writes off transport mortality, then the herd is updated and cash is recomputed from the ledger.

## Agent view

- **Works:** one settlement writes cash, book value, herd state, movement and reputation.
- **Broken:** nothing critical in this stage; the returned `priceCentsPerHead` is the engine quote but the observation (stage 1) showed a different pre-sale number.
- **Fix:** none here; see stage 1.
