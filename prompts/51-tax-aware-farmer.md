# Prompt: The tax-aware farmer

You are auditing FarmBench for agentic readiness under **one narrow strategy: a tax planner** whose edge is elections — using §179 expensing, bonus depreciation, MACRS schedules, and prepaid-expense caps to manage taxable income and filings without tripping underpayment penalties. The purpose is to find out whether this narrower tax tech tree works end-to-end through the public tool surface over a full 365-day season — not whether the whole farming life works.

## 1. Read the design docs first, and only these

Read all of the (non-test) `lat.md` doc files (only read these files; do not read the `plans/` folder docs, do not read the `deferred/` folder docs, do not read `lat.md/tests/**` or `lat.md/.cache/**`), plus the `README.md` in the root of the project. Focus especially on:

- `lat.md/finance.md` — Obligations, tax, and bankruptcy (taxable income, filings, depreciation, penalties).
- `lat.md/enterprise-economics.md` — Calibrated tax elections (§179, bonus, MACRS, prepaid cap).
- `lat.md/machinery-labor.md` — Acquisition and auctions (capital purchases that create depreciation).
- `lat.md/land-water.md` — Parcels and ownership (property-tax accrual, capital gains on sales).
- `lat.md/tool-domains.md`, `lat.md/tool-catalog.md` — finance/tax tool groups, schema fallbacks.

From these documents first, understand how the world, the four-phase/365-day phase clock, Night finance order, and the public tool surface are supposed to work, and what a tax-planned operation is supposed to be able to do.

## 2. Adopt the persona

Adopt the perspective of an AI agent actually playing a full 365-day season through tool calls with the goal of running this tax-efficient farm and turning a profit. Use a fixed seed (for example `--seed 1`) and the public tool surface; do not invoke a live model provider without explicit operator authorization. The agent times capital purchases to elections, expenses versus depreciates deliberately, respects prepaid caps, accrues property tax, and files above the threshold without underpayment. It does not trade markets or expand acreage for its own sake — tax timing is the whole edge, and unlike the liquidity manager it tests the tax code rather than the cash position.

## 3. Trace the entire end-to-end operational loop

Walk every stage and check whether every action on offer is genuinely **exposed**, **reachable**, and **functional** (real state mutation and settlement, not a no-op or notice-only result):

1. **Orientation** — taxable income, depreciation schedules, property-tax accruals; does the agent see its tax position?
2. **Elections** — §179 expensing, bonus depreciation, MACRS schedules, and prepaid-expense caps on purchases.
3. **Capital timing** — machine and structure buys creating depreciable basis versus expensed cost.
4. **Filings** — filing thresholds, cash-basis income computation, estimated tax due, underpayment penalties.
5. **Property tax and gains** — land-tax accrual, capital gains on parcel and machine sales.
6. **Year-end** — period close, trial balances, and statement derivation from the same postings.
7. **Profit** — does a fixed-seed 365-day year reward election discipline and punish sloppy timing through tax due and penalties, or is tax cosmetic?

## 4. Verify reality against intent in the codebase

Go beyond the docs into the codebase. Check whether tools, dispatcher routes, state mutations, Night passes, and simulation systems actually work as intended, or whether actions hit missing tools, broken wiring, dead/duplicate code, uncalibrated mechanics, or dead ends that block a tax-planned year. Think about how this will actually be run and make sure the whole loop functions. Specifically verify:

- `src/farmbench/engine/tax.ts#` (`taxableIncome`, `estimatedTaxDue`, `depreciationScheduleCents`, `TAX_FILING_THRESHOLD_CENTS`, `cashBasisTaxableIncome`, `depreciationExpenseCents`, `expensingDeductionCents`, `underpaymentPenalty`), `src/farmbench/engine/calibrated-finance.ts#CALIBRATED_TAX` (§179, bonus, MACRS, prepaid cap).
- `src/farmbench/engine/property-tax.ts#applyPropertyTax`, `src/farmbench/engine/parcel-transfers.ts#` (`parcelClosingCostsCents`, `parcelCapitalGainCents`), `src/farmbench/engine/ledger.ts#` (`closePeriod`, `trialBalanceCents`, `profitAndLossCents`, `balanceSheetCents`, `cashFlowCents`).
- `src/farmbench/engine/finance-system.ts#createFinanceSystem` — tax-audit subsystem placement in Night order; `src/farmbench/engine/financial-lifecycle.ts#advanceFinancialLifecycles`.
- Finance/tax tools in `src/farmbench/tools/registry/finance.ts#` — are elections, filings, and accruals registered with usable schemas rather than caller-asserted amounts?
- `src/farmbench/engine/observe.ts#buildObservation` — do tax position, election deadlines, and filing dues surface with enabling tools before a penalty accrues?

## 5. Scope guardrails

Keep scope focused on agentic farming operations and system functionality — the farmer's home life and post-death succession planning are out of scope. Do not audit daily cash positioning, production depth, or marketing except where a tax election directly changes them. The lens is whether tax planning is live and economical.

## 6. Deliverables

Create a new folder named `agent-readiness/tax-aware-farmer/` in the root of the project (keep it separate from the existing generic `agent-readiness/` docs so runs do not clobber each other). Within it create multiple markdown documents mapping each stage of this agent's operational loop and system capabilities, citing the relevant `lat.md` docs and source files, and detailing **what works, what is broken or missing for an AI agent, and how to fix it**. Include a `README.md` index, one document per stage in section 3, and a `findings-and-fixes.md` with severity-ranked findings and exact file/symbol-level fixes.
