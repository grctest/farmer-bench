# Operating line — Stages 7–9: observation, failure modes, invariants & repeatability

Overall for this group: **Partially functional**. Rejections are specific and non-destructive, and NAV includes the line as debt; the status surface is incomplete and no seeded economic reconciliation was run.

## Evidence matrix

| Stage | Public tool / schema | Registration & availability | Handler | Engine mutation | Night caller | Persisted state & invariants | Observation | Ledger / NAV | Source symbol | Evidence |
|---|---|---|---|---|---|---|---|---|---|---|
| 7 Observation/alerts | `get_credit_status`, `get_lender_status`, `buildObservation` | phase `*` (`finance.ts:1078,1261`) | registry read-only closures | none | n/a | reads only | `get_lender_status` publishes `lineLimit`, `persistedLineLimitCents`, `covenantInputs`, `termLoans`, `defaultedLoanId`, `enforcementActive`, `nextCovenantCheckDay` (`finance.ts:1382-1494`); `get_credit_status` publishes no line limit/outstanding | readable | `finance.ts:1078-1256`, `1261-1495` | source-verified |
| 8 Failure/recovery | same tools | draw/repay/pledge/payoff handlers | engine throws are mapped (`finance.ts:424-430`) | rejected draws post nothing | n/a | markers `covenant_breach_open`, `lender_consent:new_debt`, `lender_payoff:<id>` | `LOAN_LIMIT_EXCEEDED`, `SALE_REQUIRES_LIEN_RELEASE`, `PAYOFF_REQUIRED`, `INSUFFICIENT_FUNDS` all name an enabling tool | no cash mint on rejection | `finance.ts:350-430`, `finance-credit.ts:784-793,890-898,1014-1024` | source-verified |
| 9 Profit/invariants/repeatability | `get_insolvency_status` | phase `*` (`finance.ts:1502`) | `bankruptcyReason`, `terminalSettlementPayout` | none (read-only) | Night increments `negativeCashDays`/`insolventDays` (`lending-night.ts:189-205`) | `defaultedLoanId` is an input to `bankruptcyReason` (`credit.ts:147`) | publishes reason + liquidation order | NAV debt = `finance.debtCents + termLoan balances` (`scoring.ts:618-622`) | `scoring.ts:618-622,1341-1349`, `finance.ts:1502` | source-verified |

## Trace

- **Observation:** `get_lender_status` is the richer surface; `get_credit_status` does not disclose `operatingLineCents` or `debtCents`, so an agent must know to call `get_lender_status`. This is friction, not a dead loop (see OL-F1).
- **Failure modes enumerated:** insufficient cash (repay clamps to cash, `finance.ts:328-333`), over-limit draw (`LOAN_LIMIT_EXCEEDED`), pledged sale (`SALE_REQUIRES_LIEN_RELEASE`), missing payoff (`PAYOFF_REQUIRED`), duplicate pending product (`DUPLICATE_FINANCING`/`DUPLICATE_CREDIT_REQUEST`). Each returns without state mutation.
- **Invariants:** `assertStateInvariants` is part of the state seam; `defaultedLoanId` is validated to name an existing loan (`state/invariants.ts:1188-1190`). NAV counts both operating debt and term-loan balances, and terminal accrued liabilities add term-loan interest (`scoring.ts:1341-1349`).
- **Repeatability/economics:** **not verified.** A second year and a 365-day reconciliation were not run. The day-275 rollover and per-year markers (`line_frozen:<year>`, overdraft fee marker) are year-scoped in source, which is structurally repeatable, but this audit cannot claim runtime success.
