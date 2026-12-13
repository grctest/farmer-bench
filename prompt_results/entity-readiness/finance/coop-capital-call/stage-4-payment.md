# Stage 4 - Payment

Evidence class: source-verified unless labelled otherwise. Runtime: not re-probed.

## Tool

`coop_capital_call` (no defer) selects the first outstanding `coop_capital_call` item with `dueYearIndex <= current year` and `amountCents > 0`, requires cash >= amount
(`INSUFFICIENT_FUNDS` with `requiredCents`/`shortfallCents`/`borrow_operating_line`), then:
- posts `coop_equity` debit / `cash` credit for the call;
- removes the scheduled item;
- increments `coop.equityCents` and `coop.capitalCallCents`;
- returns the call id, amount, due date, deferrals, cap and updated capital-call total.

## Night

`settleDueCoopCapitalCalls` performs the same posting for a due item, re-reading the co-op
record each iteration so multiple calls in one pass do not drop an increment.

## Duplicate

A paid item is removed, so a second payment finds no item (`NO_OUTSTANDING_CALL`) and posts
nothing. The ledger and `coop.equityCents` move together (ledger/equity parity).

## Evidence matrix

| Claim | Evidence | Class |
| --- | --- | --- |
| Cash-gated before posting | `coop_capital_call` 2197-2211 | source-verified |
| One posting and item removal | 2212-2235; `#settleDueCoopCapitalCalls` | source-verified |
| Equity and ledger move together | same | source-verified |

## Verdict

Fully functional.
