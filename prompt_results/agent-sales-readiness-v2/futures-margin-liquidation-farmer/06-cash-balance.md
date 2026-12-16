# Stage 6 — Cash balance

**Question:** do margin debits, P&L credits and liquidation post equal and
opposite cash so NAV stays balanced?

## What the source shows

`src/farmbench/engine/market-system.ts#futuresSettlementEntries(margin, pnl)`:

- `cashBack = max(0, margin + pnl)` → cash debit.
- `margin` credit (releases the margin asset).
- `pnl < 0`: marketing debit `-pnl`, plus `accounts_payable` credit for the part
  of the loss beyond margin; `pnl > 0`: other_income credit `pnl`.

Every branch balances: e.g. margin 100, pnl −150 → cash 0, margin credit 100,
marketing debit 150, AP credit 50 (debits 150 = credits 150); margin 100,
pnl +20 → cash debit 120, margin credit 100, other_income credit 20.

The ledger rejects unbalanced postings (`src/farmbench/engine/ledger.ts#postLedgerEntry`),
and `finance.cashCents` is recomputed with `accountBalanceCents` after each
settlement, so NAV and the cash invariant cannot silently diverge. A loss beyond
margin becomes a real obligation rather than negative cash.

## Verdict

**Works.** Balanced by construction and verified downstream by the ledger gate.
No gap.

## Evidence

Source-verified: `engine/market-system.ts#futuresSettlementEntries`,
`engine/ledger.ts#postLedgerEntry`.
