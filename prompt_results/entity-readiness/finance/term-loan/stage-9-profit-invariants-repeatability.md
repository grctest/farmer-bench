# Stage 9 — Profit, invariants and repeatability

## Scope

Reconcile a fixed-seed 365-day year for `term loan` through all cash flows, fees and the
final settlement, repeat a second year to prove the position and standing persist, and
report technical support and economics separately.

## Source-verified reconciliation model (seed 1, `realism_v1`, `standard` opening)

Opening: cash 10,000,000¢, operating line 5,000,000¢, no term loans.

Walk for a rating-B `equipment_term` requested on day 30 for 100,000,000¢:

| Event | Ledger | Cash | Term-loan balance | NAV note |
|---|---|---|---|---|
| request / down payment (20%) | debit `equipment` 20,000,000 / credit `cash` | −20,000,000 | 0 | `equipment` ledger is not a NAV bucket; NAV −20,000,000 unless a machine is separately bought |
| disbursement (day 37) | debit `cash` 80,000,000 / credit `term_loan` | +80,000,000 | 80,000,000 | net 0 |
| daily accrual (1200 bps, neutral standing) | debit `interest` / credit `term_loan` 26,301¢ | 0 | +26,301 / night | NAV −26,301 / night |
| year end (day 365) | — | 0 | ≈ 80,000,000 + 328 × 26,301 ≈ 88,627,000 | NAV −8,627,000 from interest |
| forced settlement (terminal) | `terminalSettlementPayout` | payout reduced by | assessed `accruedLiabilitiesCents` = 80,000,000 × 1200 / 10 000 = 9,600,000¢ | **double count** (`TL-13`) |
| maturity | not reached (`dueDay + 1825`) | — | persists into year 1 | no amortising payment ever occurs (`TL-07`) |

- **Invariant**: `assertStateInvariants` pins
  `accountBalanceCents(state.ledger, 'term_loan') === sum(termLoans[].balanceCents)` and
  `finance.debtCents` to the operating-line ledger; both hold after the postings above.
- **NAV**: `computeNav` adds `termLoanDebt` (all loans except land-mortgage ids) to
  `debt`, so principal issuance is NAV-neutral while interest is a real cost.
- **Repeatability**: `termLoans` is persisted; the per-year request key
  `credit_request:<product>:<year>` allows a second loan in year 1; a repaid loan id is
  stamped in `term_loan_repaid:<id>`; the loan itself, its rate and the lender reputation
  survive the year boundary (no year reset touches `finance.termLoans`).
- **Source-derived economics**: every commercial term exceeds the 365-day horizon, so
  the instrument is a negative-carry liability in-season (≈12% p.a. capitalised at
  rating B; 5.375% FSA direct) with the borrowed cash available, and its settlement
  falls outside the run. No seed-1 committed artifact measures a real term-loan year
  (prior TL-05 remains).

## Invariants and settlement

| Check | Symbol | Result |
|---|---|---|
| Ledger / loan reconciliation | `src/farmbench/engine/ledger.ts#assertLedgerBalanced`, `state/invariants.ts#assertStateInvariants` | pass by construction |
| `defaultedLoanId` still refers to a live loan | `assertFinance` | pass; cleared on full repayment |
| NAV debt includes term balances | `src/farmbench/engine/scoring.ts#computeNav` (`termLoanDebt`) | pass |
| Terminal payout | `#terminalSettlementPayout` | subtracts capitalized balance **and** one year of accrued interest — `TL-13` |
| Persistence across tick/year | `finance.termLoans` untouched by clock reset | pass (source) |
| A second cycle | `credit_request:<product>:<year>`; one-pending guard | pass by construction |

## Findings

- **TL-13 (Medium)** — `accruedLiabilitiesCents` counts a full year of interest on top of
  the balance that already contains capitalized interest, so forced settlement/terminal
  payout is understated by up to 12% of the term balance.
- **TL-07 (High)** — no amortisation and no in-horizon maturity.
- **TL-12 (Medium)** — term debt is invisible to `Observation.finance.debtCents`.

## Verdict split

- **Technical support: partially functional.** The state, ledger, invariant and Night
  paths exist and are wired; the advertised amortising/term behaviour is missing and the
  covenant gate does not cover term-only farms.
- **Economic result: not re-probed.** No 365-day run was executed; source arithmetic
  only. Neither a generic reference profitability nor one seed can establish entity
  profitability.

## What this stage cannot claim

No fixed-seed 365-day run, no second-year run, and no runtime observation were performed
in this pass.
