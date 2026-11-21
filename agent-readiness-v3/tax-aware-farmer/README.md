# Agent readiness review v3 — the tax-aware farmer

Fresh re-analysis of whether an AI agent can run a 365-day FarmBench season through the public tool surface using one narrow strategy: tax elections (§179 expensing, bonus depreciation, MACRS schedules, prepaid-expense caps, estimated-tax timing, filing without underpayment). This is a genuine re-derivation from current source and fixed-seed (`1`) dispatcher probes, not a copy of a prior audit. No `agent-readiness/` or `agent-readiness-v2/` folder exists for this scenario; sibling v3 audits (notably `liquidity-manager-farmer` and `lender-covenant-collateral-farmer`) were read only as background context.

## Scope

- **In scope (prompt §3/§5):** the four-phase/365-day clock; the tax position visible to the agent; the four calibrated elections in `CALIBRATED_TAX`; depreciable-basis creation on machine/structure/land purchases; filing thresholds, cash-basis income, estimated tax and underpayment penalties; property-tax accrual and capital gains on parcel/machine sales; period close and statement derivation; whether a fixed-seed year rewards election discipline. Only where a tax election directly changes cash or NAV are production, marketing, or credit touched.
- **Out of scope:** farm household/succession, daily cash positioning, production depth, and marketing strategy for their own sake. The lens is solely whether the tax code is live and economical.

## Method

1. Read all non-test `lat.md/*.md` docs plus root `README.md` (excluded `lat.md/tests/**`, `lat.md/.cache/**`, `plans/**`, `deferred/**`). Focus: `lat.md/finance.md`, `lat.md/finance-night.md`, `lat.md/enterprise-economics.md`, `lat.md/machinery-labor.md`, `lat.md/land-water.md`, `lat.md/tool-domains.md`, `lat.md/tool-catalog.md`, `lat.md/tools.md`, `lat.md/simulation.md`, `lat.md/agent-readiness.md`.
2. Adopted the persona with fixed seed `1`, no live model provider. Probes used `createRun({ seed: '1' })` → `createSession` → `invokeTool`. State was read from `session.run.state` with `assertStateInvariants`, `assertLedgerBalanced`, and account-balance checkpoints. No engine code was modified; the only synthetic state was an in-memory parcel added to a throwaway state to exercise `applyPropertyTax` (the default opening owns no parcels).
3. Traced every section-3 stage for exposure, reachability, and real state mutation/settlement. Verified every section-4 symbol against current source (no v1/v2 line numbers trusted).

Probe files (outside the repository): `probe-elections.ts`, `probe-year.ts`, `probe-capital.ts`, `probe-land.ts`, `probe-propertytax.ts`, `probe-phantom.ts`. The checkout under `/workspace` intermittently returned `EIO` on reads during this session, so probes ran against a byte-for-byte copy of the current `src/` tree with the same installed packages, using the public dispatcher exactly as specified.

## Bottom line (FRESH)

**The settlement plumbing is live; the election tech tree is not.** Filing a return, applying estimated prepayments, the year-end underpayment penalty, the day-300 audit, property-tax accrual/installments, and capital-gain postings all move real cash and post balanced ledger entries on seed 1; a full 365-day loop advances 1460 ticks with invariants passing and a balanced ledger.

**What breaks the strategy:** the four calibrated elections (§179 cap/phase-out, bonus percentages, MACRS lives, prepaid-input cap) are exported helpers with **zero production callers**, and every tax figure that *is* used — income, deductions, expensing, depreciation — is a caller-supplied tool argument with no tie to farm state. `get_tax_status` is a pure calculator that returns zeros on a default call; `get_tax_forms` is the same except for prepaid/filed state; `Observation` carries no tax position and `namedDeadlines` carries no filing or estimated-tax due dates. A probe that filed `$100k` of income with **$20M of expensing and no purchases** produced `taxDueCents: 0`, no penalty, and no audit assessment after a full year — so election discipline is not rewarded because elections are free-form assertions. Honest filers are penalized (5% shortfall penalty, verified at 99,995c), cheaters are not. Profitability remains the published external-data gap: the no-op seed-1 year ends ~$54k in the red.

## Findings at a glance

| ID | Severity | Status | Summary |
|---|---|---|---|
| TAX-1 | Critical | NEW | `CALIBRATED_TAX` election helpers (§179, bonus, MACRS, prepaid cap, ag assessment) have no callers; elections are dead code |
| TAX-2 | Critical | NEW | `file_tax_return` trusts caller income/deductions/expensing with no cap or basis check; phantom $20M expensing zeroes tax |
| TAX-3 | High | NEW | `get_tax_status` is a caller-argument calculator (zeros by default); `get_tax_forms` likewise except prepaid/filed |
| TAX-4 | High | NEW | `Observation` has no tax position; `namedDeadlines` has no filing/election dues; quarterly tax notices have no amount or enabling tool |
| TAX-5 | High | NEW | No election is expressible on capital purchases; no depreciation expense account, accumulated depreciation, or nightly depreciation pass |
| TAX-6 | Medium | NEW | `cashBasisTaxableIncome`, `prepaidTaxCents`, `propertyTaxLiabilityCents`, `deferIncome` are unwired; live property tax uses a provisional rate |
| TAX-7 | Medium | NEW | `file_tax_return` has no filing window and is repeatable in-year with different figures, overwriting `taxLastFiled` |
| TAX-8 | Medium | NEW | Underpayment penalty and tax audit police filed *gross income* only, never deductions or basis |
| TAX-9 | Medium | NEW | Land/machine sale gains post to `other_income` with no capital-gains treatment; `sell_land` trusts caller cost basis |
| TAX-10 | Medium | NEW | `closePeriod` and `trialBalanceCents` have no callers; no balance-sheet tool; statements are not closed into a year |
| TAX-11 | High (design) | still-open | No profitability floor; seed-1 no-op year ends ~$54k in the red; tax cannot create income |
| TAX-12 | Low | NEW | No tax levers in `get_profit_levers`/opportunities; quarterly notices carry no enabling tool |

Status vocabulary: **NEW** (freshly derived in this audit), **still-open** (known cross-persona gap needing external economic data or a product decision). There are no prior per-scenario findings to mark FIXED; where a mechanism genuinely works it is described as "live/verified" in the stage docs rather than stamped FIXED.

## Document map

| Document | Covers |
|---|---|
| [stage-1-orientation.md](stage-1-orientation.md) | Tax position, `get_tax_status`, `get_tax_forms`, `Observation`, deadlines, filings readouts |
| [stage-2-elections.md](stage-2-elections.md) | §179, bonus, MACRS, prepaid cap; caller-asserted vs state-derived; phantom-deduction probe |
| [stage-3-capital-timing.md](stage-3-capital-timing.md) | `buy_machine`/`sell_machine`, structure/land basis, absence of depreciation postings |
| [stage-4-filings.md](stage-4-filings.md) | Filing threshold, `file_tax_return`, `pay_estimated_tax`, underpayment penalty, audit, extension |
| [stage-5-property-tax-and-gains.md](stage-5-property-tax-and-gains.md) | `applyPropertyTax`, payable-wall visibility, parcel/machine capital gains |
| [stage-6-year-end.md](stage-6-year-end.md) | Period close, trial balance, `buildFinancialReport`, statement derivation |
| [stage-7-profit.md](stage-7-profit.md) | Seed-1 365-day ledgers, penalty cash impact, profitability verdict |
| [findings-and-fixes.md](findings-and-fixes.md) | Severity-ranked findings with exact file/symbol-level fixes |

## Severity legend

- **Critical** — makes the headline strategy (tax elections) non-functional or trivially gameable.
- **High** — blocks or materially misleads a competent tax planner; also used for design gaps needing external data.
- **Medium** — survivable but uncalibrated, dead, or inconsistent with the documented design.
- **Low** — deterministic detail that costs rounds or violates the stated observability design.
