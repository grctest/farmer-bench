# Stage 9 — Profit, invariants and repeatability (operating line)

Verdict: **Partially functional** technically; **Not verifiable** economically. Evidence class: **source-verified** for invariants, **not re-probed** for runtime.

## Evidence matrix

| Gate | Evidence | Result |
|---|---|---|
| Post once | Every draw/repay/accrual is one balanced `postLedgerEntry`; `repay_operating_line` pays interest before principal | Pass |
| Ledger balanced | `src/farmbench/engine/state/invariants.ts#assertLedgerBalanced`; cash equals `finance.cashCents` | Pass |
| NAV includes the line | `src/farmbench/engine/scoring.ts#computeNav` subtracts `finance.debtCents` and `termLoanDebt` separately (no double count) | Pass |
| Debt-to-ledger reconciliation | No invariant compares `finance.debtCents` with `operating_loan + accrued_interest`; only safe-integer/range checks at `invariants.ts` counters | **Gap (OL-F)** |
| Year boundary | `yearIndex` advances; `line_frozen:<year>`, covenant markers and reputation persist; rollover/covenant checks repeat each year | Pass (persistence is also why OL-C bites) |
| Second season | The line and standing are persisted state; a second year re-runs the same Night passes | Source-verified structurally |
| Economics | No authorized fixed-seed 365-day run; no entity-specific interest/fee/Nav evidence | **Not verifiable** |

## Trace

- Invariants: `src/farmbench/engine/state/invariants.ts#assertSummaryInvariants` (cash parity, safe counters), `#assertLedger` (balanced, unique posting ids, term-loan parity).
- NAV: `src/farmbench/engine/scoring.ts#computeNav`; terminal gate `#bankruptcyReason`.
- Ledger: `src/farmbench/engine/ledger.ts#postLedgerEntry`, `#assertLedgerBalanced`.

## Findings

- **Medium (OL-F)**: `finance.debtCents` is a parallel counter with no invariant tying it to `operating_loan + accrued_interest`; a handler that updates one side only would corrupt covenant/insolvency reads without failing the invariant sweep. Fix: add the parity check to `assertFinance` and a regression that a draw + accrual + repay round-trips.
- **Not verifiable**: profitability of an operating line for one seed. A source-only audit cannot claim a 365-day run succeeds; no runtime evidence exists in this snapshot.
