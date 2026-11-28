# Estate liquidity

**Docs:** `lat.md/finance.md#Obligations, tax, and bankruptcy`, `lat.md/community-welfare.md#Succession`. **Source:** `engine/succession.ts#DEFAULT_ESTATE_COST_CENTS:29`, `engine/succession.ts#planSuccession:39`, `tools/registry/operations.ts:713-745`, `engine/ledger.ts#assertLedgerBalanced:223`. Evidence `S`.

## Intended behaviour

The estate cost must be funded from cash before the plan posts; a zero-cost plan must not earn the +5 lender standing.

## Verified path

| Lever | Observed | Class |
| --- | --- | --- |
| Zero-cost filing | Engine now requires `estateCostCents >= 1` and posts `professional_fees` debit / `cash` credit before anything else (`succession.ts:50-75`); the tool's `PRECONDITION_FAILED` path leaves state unchanged — **former SS-1 fixed** `S` | guarded |
| Insufficient cash | Tool returns `INSUFFICIENT_CASH` (`operations.ts:716-725`); engine throws `RangeError` (`succession.ts:56-58`) `S` | guarded |
| Standing timing | `adjustReputation(next,'lender',5,...)` runs only after the balanced posting (`:107`) `S` | guarded |
| Constant drift | Auto-file uses `DEFAULT_ESTATE_COST_CENTS = 250,000` (`succession.ts:132,139`) `R`; the tool still duplicates a `250_000` literal (`operations.ts:714`) — **F-4 (Low)** | note |

## Verdict

**HELD** on the free-standing exploit. **One Low finding F-4** over the duplicated literal.
