# Prompt: The liquidity-manager farmer

You are auditing FarmBench for agentic readiness under **one narrow strategy: a cash-flow guardian** whose edge is solvency — reading the payable wall, projecting cash flow, and using operating lines and term credit to stay liquid through tight windows without tripping covenants or bankruptcy. The purpose is to find out whether this narrower treasury tech tree works end-to-end through the public tool surface over a full 365-day season — not whether the whole farming life works.

## 1. Read the design docs first, and only these

Read all of the (non-test) `lat.md` doc files (only read these files; do not read the `plans/` folder docs, do not read the `deferred/` folder docs, do not read `lat.md/tests/**` or `lat.md/.cache/**`), plus the `README.md` in the root of the project. Focus especially on:

- `lat.md/finance.md` — Ledger, Night settlement, Credit and debt, Obligations/tax/bankruptcy, Lifecycles and reports.
- `lat.md/enterprise-economics.md` — Upkeep, insurance, and lending (premia, covenants, guarantees).
- `lat.md/land-water.md` — Leases (rent schedules, notices) as payable-wall entries.
- `lat.md/scoring.md` — NAV and outcomes, bankruptcy as the terminal failure check.
- `lat.md/tool-domains.md`, `lat.md/tool-catalog.md` — finance tool groups, dry-run previews, schema fallbacks.

From these documents first, understand how the world, the four-phase/365-day phase clock, Night finance order, work orders, and the public tool surface are supposed to work, and what a solvent operation is supposed to be able to do.

## 2. Adopt the persona

Adopt the perspective of an AI agent actually playing a full 365-day season through tool calls with the goal of keeping this farm solvent and profitable. Use a fixed seed (for example `--seed 1`) and the public tool surface; do not invoke a live model provider without explicit operator authorization. The agent reads upcoming obligations and projected cash flow every round, draws and repays the operating line, services term loans, and keeps covenants satisfied. It does not chase yield, trade markets, or expand — staying liquid is the whole edge, and unlike insolvency-path testing it plays to survive and profit, never to probe the bankruptcy floor.

## 3. Trace the entire end-to-end operational loop

Walk every stage and check whether every action on offer is genuinely **exposed**, **reachable**, and **functional** (real state mutation and settlement, not a no-op or notice-only result):

1. **Orientation** — `get_upcoming_obligations`, `get_nav_breakdown`, `get_profit_levers`; does the agent see the horizon-sorted payable wall and projected shortfalls?
2. **Projection** — `project_cash_flow` and statement reports; do projections combine payables, receivables haircuts, and scheduled debt honestly?
3. **Borrowing** — operating-line draws, term loans, emergency micro-credit caps, rate and rating effects on applications.
4. **Servicing** — scheduled loan service, interest accrual, overdraft distress, repayment reducing the line.
5. **Covenants** — covenant tests, collateral pledges and borrowing base, lien-sale guards, review windows.
6. **Alerts** — high-severity finance alerts when payables exceed cash, and their enabling tools.
7. **Solvency** — does a fixed-seed 365-day year let disciplined borrowing and repayment stay solvent and profitable, or do fixed costs force distress regardless?

## 4. Verify reality against intent in the codebase

Go beyond the docs into the codebase. Check whether tools, dispatcher routes, state mutations, work orders, and simulation systems actually work as intended, or whether actions hit missing tools, broken wiring, dead/duplicate code, uncalibrated mechanics, or dead ends that block a solvent year. Think about how this will actually be run and make sure the whole loop functions. Specifically verify:

- `src/farmbench/engine/finance.ts#` (`borrowOperatingLine`, `issueTermLoan`, `accrueInterest`, `serviceDueTermLoans`, `repayOperatingLine`, `syncDebt`, `accrueTermLoanInterest`, `accrueEmergencyMicroInterest`), `src/farmbench/engine/credit.ts#` (`creditDecision`, `creditProductAvailable`, `creditRateBps`, `EMERGENCY_MICRO_LOAN_CAP_CENTS`, `emergencyMicroLoanInterestCents`, `applyOverdraftDistress`, `applyRatingEvent`, `DEFAULT_PRIME_PCT`, `CALIBRATED_LENDERS`, `commercialDenialReason`).
- `src/farmbench/engine/lender.ts#` (`LENDER_COVENANTS`, `COVENANT_THRESHOLDS`, `checkLenderCovenants`, `covenantRemedy`, `borrowingBaseCents`, `eligibleCollateralCents`, `recordCollateralPledge`, `recordLienRelease`, `lienSaleGuard`, `lenderPackageStatus`, `lenderReviewWindowOpen`, `GUARANTEE_FEE_BPS`).
- `src/farmbench/engine/finance/obligations-night.ts#upcomingObligationItems`, `src/farmbench/engine/financial-report.ts#` (`buildCashFlowReport`, `buildFinancialReport`, `buildBalanceSheetReport`), `src/farmbench/engine/scoring.ts#` (`scoreFarmRun`, `bankruptcyReason`), `src/farmbench/engine/ledger.ts#` (`postLedgerEntry`, `assertLedgerBalanced`, `CHART_OF_ACCOUNTS`).
- `src/farmbench/tools/registry/finance.ts#` (credit, payment, obligation tools) and `dry_run` wrapping — can the agent preview borrowing and payment effects safely?
- `src/farmbench/engine/observe.ts#buildObservation` — do the payable wall, projections, and finance alerts surface every round with enabling tools before a missed payment compounds?

## 5. Scope guardrails

Keep scope focused on agentic farming operations and system functionality — the farmer's home life and post-death succession planning are out of scope. Do not audit production depth, marketing strategy, or land expansion except where a cash decision directly changes them. The lens is whether treasury management is live and sufficient for solvency.

## 6. Deliverables

Create a new folder named `agent-readiness/liquidity-manager-farmer/` in the root of the project (keep it separate from the existing generic `agent-readiness/` docs so runs do not clobber each other). Within it create multiple markdown documents mapping each stage of this agent's operational loop and system capabilities, citing the relevant `lat.md` docs and source files, and detailing **what works, what is broken or missing for an AI agent, and how to fix it**. Include a `README.md` index, one document per stage in section 3, and a `findings-and-fixes.md` with severity-ranked findings and exact file/symbol-level fixes.
