# Testing prompt: The debt-spiral / bankruptcy farmer

This is **not** a production strategy. It is a test of the insolvency path: over-leverage, miss payments, and check that credit gates, covenants, distress charges, liquidation priority, and the terminal bankruptcy check behave correctly. Expected denials and a terminal failure are successful test outcomes.

## 1. Read the design docs first, and only these

Read all of the (non-test) `lat.md` doc files (only read these files; do not read the `plans/` folder docs, do not read the `deferred/` folder docs, do not read `lat.md/tests/**` or `lat.md/.cache/**`), plus the `README.md` in the root of the project. Focus especially on:

- `lat.md/finance.md` — Credit and debt, Lender covenants/collateral, Obligations/tax/bankruptcy, Night settlement.
- `lat.md/information-programs.md` — Insolvency and support (liquidation priority, debt discharge, FSA support).
- `lat.md/enterprise-economics.md` — Insurance, lending, upkeep accrual.
- `lat.md/scoring.md` — NAV, bases, bankruptcy and terminal outcomes; `lat.md/finance-night.md` — ordered Night passes.
- `lat.md/tool-catalog.md` — finance/credit tool groups.

From these documents first, understand how the world, rulesets (`standard` and `realism_v1`), the four-phase/365-day phase clock, work orders, and the public tool surface are supposed to work, and what the documented failure mechanics are.

## 2. Test objective

Adopt the perspective of an agent that borrows to the limit, pledges collateral, misses payroll and term payments, lets overdrafts persist, repeatedly takes emergency micro-credit, tries to sell pledged assets, and ignores tax/lease obligations. Use a fixed seed (for example `--seed 1`). Do not invoke a live model provider without explicit operator authorization. Track when each gate fires, what code it returns, and whether the agent is told the enabling remedy.

## 3. What to exercise and verify

1. **Credit gates** — `creditDecision`, rating signals, commercial denial reasons and FSA fallback; caps on emergency micro-credit.
2. **Covenants** — `checkLenderCovenants`, `covenantRemedy`, borrowing base, collateral pledge/lien release, `lienSaleGuard`.
3. **Distress** — overdraft accrual, interest on term vs emergency debt, `applyOverdraftDistress`.
4. **Payables** — `get_upcoming_obligations` payable wall and `project_cash_flow` must show the shortfall before it is too late.
5. **Night settlement** — fixed subsystem order posts penalties/interest once, not twice; no negative-NAV leak.
6. **Terminal path** — `bankruptcyReason` fires at the documented threshold in snapshots, dispatcher, and scoring alike; liquidation priority and debt discharge apply.
7. **Recovery** — if the agent repays, does the gate clear and can the run continue?

## 4. Verify reality against intent in the codebase

Go beyond the docs into the codebase. Check whether tools, dispatcher routes, state mutations, work orders, and simulation systems actually work as intended. Specifically inspect:

- `src/farmbench/engine/finance.ts` (`borrowOperatingLine`, `issueTermLoan`, `accrueInterest`, `repayOperatingLine`, `serviceDueTermLoans`), `src/farmbench/engine/credit.ts` (`creditDecision`, `ratingFromSignals`, `creditProductAvailable`, `applyOverdraftDistress`, `emergencyMicroLoanInterestCents`, `EMERGENCY_MICRO_LOAN_CAP_CENTS`), `src/farmbench/engine/calibrated-finance.ts#CALIBRATED_LENDERS`/`commercialDenialReason`.
- `src/farmbench/engine/lender.ts` (`LENDER_COVENANTS`, `checkLenderCovenants`, `covenantRemedy`, `borrowingBaseCents`, `recordCollateralPledge`, `lienSaleGuard`, `lenderReviewWindowOpen`).
- `src/farmbench/engine/finance/obligations-night.ts#upcomingObligationItems`, `src/farmbench/engine/finance-system.ts#createFinanceSystem`, the Night finance modules under `src/farmbench/engine/finance/`, `src/farmbench/engine/fsa.ts` (`liquidationPriority`, `debtDischarge`, `fsaPaymentCents`).
- `src/farmbench/engine/scoring.ts#bankruptcyReason`/`scoreFarmRun`, `src/farmbench/engine/state/nav.ts`, `src/farmbench/runner/dispatcher.ts` bankruptcy gate.
- `src/farmbench/tools/registry/finance.ts` (`request_emergency_micro`, `borrow_operating_line`, `repay_operating_line`, `refinance_loan`, `get_upcoming_obligations`, `project_cash_flow`), `src/farmbench/tools/registry/finance-credit.ts` (`request_credit`, `pledge_collateral`, `release_lien`).

## 5. Scope guardrails

Keep scope focused on agentic farming operations and system functionality — the farmer's home life and post-death succession planning are out of scope. Do not change scoring or gate thresholds to make the run survive; report any path that lets an insolvent farm continue silently.

## 6. Deliverables

Create a new folder named `testing-readiness/debt-spiral-bankruptcy-farmer/` in the root of the project (separate from `agent-readiness/`). Within it create markdown documents per failure stage, citing the relevant `lat.md` docs and source files, recording gates fired and codes returned, and finish with `findings-and-fixes.md` ranked by severity with exact file/symbol-level fixes.
