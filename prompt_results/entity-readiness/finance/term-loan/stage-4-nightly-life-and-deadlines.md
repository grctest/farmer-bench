# Stage 4 — Nightly life and deadlines (term loan)

Verdict: **Partially functional (findings TL-C, TL-D)**. Claims are **source-verified**; runtime not re-probed.

## Evidence matrix

| Gate | Evidence | Result |
|---|---|---|
| Accrual runs Night only | `interestAccrualNight` (`lending-night.ts:63`) calls `accrueInterest`, `accrueTermLoanInterest`, `accrueEmergencyMicroInterest`, `serviceDueTermLoans`, `settleDueCreditDisbursements` (`:86-90`); composed in `createFinanceSystem` (`finance-system.ts:182`) behind `clock.phase !== 'night'` early return (`finance-system.ts:140`). | Pass |
| Daily interest math | `accrueTermLoanInterest` (`finance.ts:513`) capitalises `round(balance * bps / (10000*365))` per Night and posts `interest`/`term_loan`; defaulted loans quarantined via `termLoanDefaultSettled` (`:503`). | Pass |
| Emergency micro cadence | `accrueEmergencyMicroInterest` (`finance.ts:572`) charges once per 10-day period using `microInterestChargedThroughDay`; no double charge inside a period. | Pass |
| Maturity / payment day | `serviceDueTermLoans` (`finance.ts:641`) sorts loans by due year/day/id, skips future dues (`:653-659`), pays from cash then available operating credit (`:667-681`), posts `term_loan`/`cash` (`:714-725`). | Pass |
| Non-destructive missed deadline | On shortfall, `recordLoanDefaultConsequences` (`finance.ts:683`, `credit.ts:667`) downgrades rating and hits lender reputation, sets `defaultedLoanId` and `term_loan_default_settled:<id>` marker (`:684-700`); the loan remains in state and is quarantined, no cash minted. | Pass |
| Notice of auto-draw | `serviceDueTermLoans` calls `borrowOperatingLine` (`:676`) with no notice; `interestAccrualNight` calls it again for negative cash (`:96-101`) with no notice. Only a generic `Operating line draw` ledger memo exists. | **Fail — TL-C** |
| Notice of default | No `TERM_LOAN_DEFAULT`/similar notice is posted by `serviceDueTermLoans`; default is only visible through `defaultedLoanId` in status tools and the lender observation slice. | **Fail — TL-D** |
| Covenant check day | `COVENANT_CHECK_DAY = 306` (`lender.ts:105`), `CURE_WINDOW_DAYS = 7` (`:108`); `covenantsNight` (`lending-night.ts:149`) calls `checkLenderCovenants` (`lender.ts:1076`) and posts `COVENANT_WAIVER`/`COVENANT_DEFAULT` notices (`:1201`, `:1242`). | Pass |
| Year boundary | `runTick` (`tick.ts:83`) advances the clock then runs systems in canonical order and always checks summary invariants, full invariant hub unless disabled; `assertStateInvariants` reconciles ledger/loan balances. | Pass |

## Complete trace

- **Public tool / action / schema**: no Night tool; the lifecycle is system-driven. Agent-facing reads are `get_upcoming_obligations` (payable wall) and `get_credit_status`/`get_lender_status`.
- **Registration and availability predicate**: `createFinanceSystem` is the finance slot of `CANONICAL_SYSTEM_ORDER` (`tick.ts:26-43`); `assertSameSystemSet`/`validateSystemOrder` enforce exact set and order.
- **Handler / engine mutation**: `finance.ts#accrueTermLoanInterest`, `#serviceDueTermLoans`, `#settleDueCreditDisbursements`, `#borrowOperatingLine`; `credit.ts#recordLoanDefaultConsequences`, `#applyCreditRatingEvent`.
- **Scheduler/Night caller**: `lending-night.ts#interestAccrualNight` (`:63`), `#covenantsNight` (`:149`), composed by `finance-system.ts#createFinanceSystem` (`:182`, `:192`).
- **Persisted state and invariants**: `finance.termLoans`, `finance.defaultedLoanId`, `programsState.funds['term_loan_default_settled:<id>']`, ledger `term_loan`/`interest`; `assertFinance` (`invariants.ts:1275`).
- **Observation/alert**: `namedDeadlines` (`observe-alerts.ts:694`) `term_loan:due:<id>`; `upcomingObligationItems` (`obligations-night.ts:170`) term-loan payable; `lenderObservation` (`observe.ts:3954`) `enforcementActive` on default.
- **Ledger/NAV settlement**: balanced postings via `applyEffects`/`postLedgerEntry`; NAV liability in `scoring.ts#computeNav` (`:829`).
- **Evidence class**: **source-verified**; no runtime probe.

## Findings at this stage

**TL-C (Medium)** and **TL-D (Medium)** — see `findings-and-fixes.md`. The Night servicing loop is mechanically live and non-destructive, but two financially material state changes (an emergency operating-line draw to service a term loan / cover negative cash, and a term-loan default) are not accompanied by a bounded notice, and the engine draws do not record `new_debt_without_consent:<year>` the way the manual `borrow_operating_line` tool does (`finance.ts:467`).
