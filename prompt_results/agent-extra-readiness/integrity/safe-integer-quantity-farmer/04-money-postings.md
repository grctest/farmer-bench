# Stage 4 — Money postings

## Contract

All cash and price fields must remain non-negative safe integers after postings.

## Implementation and live-caller chain

`postLedgerEntry` (`engine/ledger.ts:141-199`) applies `assertSafeInteger` to line amounts (`:185-186`); `assertFinance` and `assertNonNegative` (`invariants.ts:113-114,1244-1374`) validate money fields including `finance.cashCents` (`:1364-1366`).

## Evidence

- **source-verified:** guard and hub chains.

## Verdict

**Works.** No finding.

See [findings-and-fixes.md](findings-and-fixes.md) for severity-ranked findings and exact fixes.
