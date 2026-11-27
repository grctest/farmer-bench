# Stage 5 — Capped settlement

A capped-but-accepted call must still post real cash/receivables, not zero or a notice.

## Intent (docs)

`lat.md/finance.md#Ledger` requires balanced postings for every money movement; `lat.md/finance-night.md` feeds NAV from settled cash.

## Source-verified chain

- `engine/ancillary-income.ts#cappedAncillaryIncomeCents:72-80` clips gross to the phase cap and reports `capped: true`; it is called live at `finance.ts:2142`.
- `recordedCents = min(capped.incomeCents, remainingCap, remainingSeasonCap)` (`finance.ts:2143-2147`) is the amount actually settled.
- Ledger legs at `finance.ts:2229-2306`: `cash` debit for `netCents > 0`, `custom_work` credit for `recordedCents > 0`, plus `fuel`/`labor`/`repairs`/`contractor_expense` debits and `losses` for liability; `postLedgerEntry` (`ledger.ts:141-200`) validates balance and the handler syncs `finance.cashCents` from the cash account (`:2308-2313`).
- A capped call returns `code:'OK'` with `cappedCents: grossCents - recordedCents` (`:2354-2373`), so the agent can see the clipping amount. The early no-op return at `:2207-2227` applies only when income, costs and liability are all zero.

## Verdict

**Functional.** Capped-but-accepted calls genuinely post cash and income; there is no notice-only settlement seam.
