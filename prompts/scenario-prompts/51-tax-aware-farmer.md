# Prompt: The tax-aware farmer

You are auditing FarmBench for agentic readiness under **one narrow strategy: a tax planner** whose edge is elections — using §179 expensing, bonus depreciation, MACRS schedules, and prepaid-expense caps to manage taxable income and filings without tripping underpayment penalties. The purpose is to find out whether this narrower tax tech tree works end-to-end through the public tool surface over a full 365-day season — not whether the whole farming life works.

## 1. Read the design docs first, and only these

Read all non-test Markdown files directly under `lat.md/` (exclude `lat.md/tests/**` and `lat.md/.cache/**`), plus root `README.md` and `CHANGELOG.md`. Treat `lat.md/tool-catalog.md`, `lat.md/tool-plumbing.md` and `lat.md/tools.md` as the current implementation map; do not read `plans/` or `deferred/`.

Work source-first. Form current findings before consulting any `agent-readiness*/`, `code-quality*/`, or sales/environmental audit. Prior reports may preserve finding IDs and suggest probes, but they cannot establish current status. Use `lat locate` or direct reads if semantic search is unavailable. Do not run `bun test`, the full check chain, or a live model provider. Record the seed, ruleset, opening scenario, and horizon for any evidence used. A minimal fixed-seed public-dispatcher probe is optional only with explicit operator authorization; otherwise mark runtime behavior as not re-probed. Committed artifacts are dated evidence, not proof that today's source still behaves identically.

Label every material claim **source-verified**, **committed-artifact**, **runtime-probed**, or **historical**. Source-derived arithmetic can prove an impossibility such as a bearing period exceeding the horizon, but it cannot prove that a dispatcher path succeeds.

Focus especially on:

- `lat.md/finance.md` — Ledger; Night settlement; Credit and debt; Obligations, tax, and bankruptcy; Lifecycles and reports.
- `lat.md/finance-night.md` — Tax and obligations; Lending and covenants.
- `lat.md/machinery-labor.md` — Acquisition and auctions; Inputs and upkeep.
- `lat.md/land-water.md` — Parcels and ownership.
- `lat.md/scoring.md` — NAV and outcomes.
- `lat.md/invariants.md` — Invariant hub; Sensing, water, waste, manure.
- `lat.md/tool-catalog.md`, `lat.md/tool-plumbing.md`, `lat.md/tools.md`, `lat.md/tool-domains.md`, `lat.md/lat.md` and `lat.md/provenance-integrity.md` — current implementation map and hardening context, not proof of runtime success.

From these documents first, understand how the world, the four-phase/365-day phase clock, Night finance order, and the public tool surface are supposed to work, and what a tax-planned operation is supposed to be able to do.

## 2. Adopt the persona

Adopt the perspective of an AI agent actually playing a full 365-day season through tool calls with the goal of running this tax-efficient farm and turning a profit. Use a fixed seed (for example `--seed 1`) and the public tool surface; do not invoke a live model provider without explicit operator authorization. The agent times capital purchases to elections, expenses versus depreciates deliberately, respects prepaid caps, accrues property tax, and files above the threshold without underpayment. It does not trade markets or expand acreage for its own sake — tax timing is the whole edge, and unlike the liquidity manager it tests the tax code rather than the cash position.

Before collecting evidence, record the fixed seed, ruleset id, opening scenario/state and active domains, and 365-day horizon. Work source-first. Form current findings before consulting any `agent-readiness*/`, `code-quality*/`, or sales/environmental audit. Prior reports may preserve finding IDs and suggest probes, but they cannot establish current status. Do not run `bun test`, the full check chain, or a live model provider. A minimal fixed-seed public-dispatcher probe is optional only with explicit operator authorization; otherwise mark runtime behavior as not re-probed. Committed artifacts are dated evidence, not proof that today's source still behaves identically. Label every material claim **source-verified**, **committed-artifact**, **runtime-probed**, or **historical**. Do not assume seed 1 profitability or generic reference profitability proves this persona; report technical support and economic viability separately. Treat the existence of caller election controls as something to prove, not assume.

## 3. Trace the entire end-to-end operational loop

Classify a stage as **fully functional** only when all applicable gates pass:

- **Exposed** — exactly one registry entry; correct phase/domain; provider-visible; exported schema admits every handler action, argument, alias, and required alternative; no placeholder or shadow registration.
- **Reachable** — `availableToolsForState`, active-domain/opening-state prerequisites, phase locks, capacity, inventory, cash, certifications, and enabling tools let a correct agent arrive without hidden state or caller-forged values.
- **Executed** — dispatcher validation, normalization, and idempotency route to the real handler; synchronous actions mutate state; work orders bind qualified resources or queue with an actionable activation path; scheduler/Night systems actually run.
- **Effective** — the intended production, quality, risk, compliance, or economic variable changes; dependent reads and settlement consume persisted truth rather than caller labels; every sale outlet enforces the same gates.
- **Observable and recoverable** — observations, status tools, alerts, deadlines, and opportunities disclose state, prerequisites, and the next enabling tool; rejection codes are specific and non-destructive; retry and recovery paths work.
- **Settled and durable** — cash, receivables, inventory, and NAV post once; invariants and snapshots survive the next tick, phase, and year boundary; scoring includes the relevant assets and liabilities.
- **Repeatable and economical** — a second cycle or equivalent season path works, guard paths fail safely, and a fixed-seed 365-day run can reach terminal state without harness faults. Report technical support and economic viability separately; neither generic reference profitability nor one seed establishes persona profitability.

For each stage record the public tool/action and exact schema, registration and availability predicate, handler, engine mutation, scheduler/Night caller, persisted state and invariants, observation/alert, ledger/NAV settlement, exact source symbol, and evidence class. A helper, constant, state field, or notice without a live caller is not an implemented loop.

1. **Orientation** — use `get_tax_status` (`*`), `get_tax_forms` (`*`), `get_upcoming_obligations` (`*`), `get_finance` (`*`), and `get_nav_breakdown` (`*`) to read measured income, purchase basis, §179/bonus/MACRS outputs, prepayments, property-tax installments, and filing state. Verify that readouts and alerts use the same state-derived position.
2. **Elections** — compare `get_tax_forms` what-if inputs with `taxElectionState` and `CALIBRATED_TAX`; then test `file_tax_return` (`M/A/E`) with `expensingLimitCents`, `assetCostCents`, and deduction aliases. Current code derives the actual election from recorded basis; verify whether any public mutation lets the agent choose an asset class or expense-versus-depreciate treatment, and do not invent one.
3. **Capital timing** — trace `buy_machine`, `sell_machine`, `sell_structure`, `buy_land`, `sell_land` (`M/A/E`), and `order_input` (`M/A/E`) into recorded purchase basis, prepaid-expense accounting, depreciation, and cash. Verify that asset identity, cost, and tax basis persist once and that a rejected purchase leaves no basis or ledger residue.
4. **Filings** — use `pay_estimated_tax` and `file_tax_return` (`M/A/E`); verify the day-300 window, once-per-crop-year guard, measured income, prepayment application/refund, unsupported-deduction assessment, and cash sufficiency. Trace `postUnderpaymentPenalty` and `taxAuditNight` rather than assuming the filing handler alone settles every penalty.
5. **Property tax and gains** — trace `propertyTaxNight`, `buy_land`/`sell_land`, `landSaleGainCents`, and `postLandSaleGain`; separately check whether `sell_machine` or `sell_structure` creates any tax-basis or capital-gain treatment. Do not assume parcel and equipment disposals have parity.
6. **Year-end** — use `get_financial_report` (`*`) for its advertised P&L view, then trace `closePeriod`, `trialBalanceCents`, `profitAndLossCents`, `balanceSheetCents`, and `cashFlowCents`. The public report is not proof that period close, trial balance, balance sheet, or cash-flow tools are exposed; verify actual callers and the day-365 finance order.
7. **Profit** — reconcile tax due, refunds, penalties, property tax, capital gains, prepaid assets, debt, and terminal NAV across the season and a second filing cycle. Separate technical support from economic viability; do not infer persona profitability from seed 1 or the generic reference year.

## 4. Verify reality against intent in the codebase

Re-derive reality from current code. Start at `TOOL_REGISTRY`, follow `providerVisibleTools`/`exportToolSchemas`, `availableToolsForState`, `validateToolArgs`/`normalizeToolArgKeys`, and `invokeTool`, then trace handler → engine mutation → scheduler/Night → observation → ledger/scoring → invariants. Search for callers of every named helper. Check success and rejection/rollback paths, duplicate registrations, schema parity, caller-controlled economics, units and integer quantities, ID uniqueness, phase/horizon boundaries, and persistence across a tick. Use the current owner of a split or moved symbol rather than assuming an older aggregate file still contains it.

Specifically verify:

- `src/farmbench/tools/registry/finance.ts#financeToolEntries`, `src/farmbench/tools/registry/finance-tax.ts#financeTaxToolEntries`, `src/farmbench/tools/registry/finance-filings.ts#financeFilingsToolEntries`, `src/farmbench/tools/registry/observe.ts#observeToolEntries`, `src/farmbench/tools/registry/machinery.ts#machineryToolEntries`, `src/farmbench/tools/registry/structures.ts#structuresToolEntries`, `src/farmbench/tools/registry/leases.ts#leasesToolEntries`, and `src/farmbench/tools/registry/inputs.ts#inputsToolEntries`; check exact phases, aliases, required arguments, and the absence of shadow tax registrations.
- `src/farmbench/engine/calibrated-finance.ts#CALIBRATED_TAX`, `src/farmbench/engine/calibrated-finance.ts#section179DeductionCents`, `src/farmbench/engine/calibrated-finance.ts#bonusDepreciationPct`, `src/farmbench/engine/calibrated-finance.ts#macrsLifeYears`, and `src/farmbench/engine/calibrated-finance.ts#prepaidInputCapCents` through `src/farmbench/engine/tax.ts#taxElectionState` and `src/farmbench/engine/tax.ts#recordedPurchaseBasisCents`.
- `src/farmbench/engine/tax.ts#stateDerivedTaxPosition`, `src/farmbench/engine/tax.ts#validateTaxElection`, `src/farmbench/engine/tax.ts#taxableIncome`, `src/farmbench/engine/tax.ts#estimatedTaxDue`, `src/farmbench/engine/tax.ts#cashBasisTaxableIncome`, `src/farmbench/engine/tax.ts#depreciationExpenseCents`, `src/farmbench/engine/tax.ts#expensingDeductionCents`, `src/farmbench/engine/tax.ts#depreciationScheduleCents`, `src/farmbench/engine/tax.ts#TAX_FILING_THRESHOLD_CENTS`, and `src/farmbench/engine/tax.ts#underpaymentPenalty`; distinguish live filing math from exported-only helpers.
- `src/farmbench/engine/tax.ts#postUnderpaymentPenalty`, `src/farmbench/engine/tax.ts#landSaleGainCents`, `src/farmbench/engine/tax.ts#postLandSaleGain`, `src/farmbench/engine/property-tax.ts#applyPropertyTax`, `src/farmbench/engine/parcel-transfers.ts#parcelClosingCostsCents`, and `src/farmbench/engine/parcel-transfers.ts#parcelCapitalGainCents`; verify which symbols have current callers.
- `src/farmbench/engine/finance-system.ts#createFinanceSystem`, `src/farmbench/engine/finance/tax-audit-night.ts#taxAuditNight`, `src/farmbench/engine/finance/obligations-night.ts#propertyTaxNight`, `src/farmbench/engine/finance/lending-night.ts#settlementSweepsNight`, and `src/farmbench/engine/financial-lifecycle.ts#advanceFinancialLifecycles`; preserve the actual Night order and once-per-year markers.
- `src/farmbench/engine/ledger.ts#postLedgerEntry`, `src/farmbench/engine/ledger.ts#closePeriod`, `src/farmbench/engine/ledger.ts#trialBalanceCents`, `src/farmbench/engine/ledger.ts#profitAndLossCents`, `src/farmbench/engine/ledger.ts#balanceSheetCents`, `src/farmbench/engine/ledger.ts#cashFlowCents`, `src/farmbench/engine/financial-report.ts#buildFinancialReport`, `src/farmbench/engine/financial-report.ts#buildBalanceSheetReport`, and `src/farmbench/engine/financial-report.ts#buildCashFlowReport`; identify any statement helper with no live caller.
- `src/farmbench/engine/observe.ts#buildObservation`, `src/farmbench/engine/observe-alerts.ts#noticeEnablingTool`, and `src/farmbench/engine/observe-alerts.ts#namedDeadlines`; reconcile `src/farmbench/engine/scoring.ts#computeNav` and `src/farmbench/engine/state/invariants.ts#assertStateInvariants` across the filing night and year boundary.
- Check caller-trusted income, deductions, asset cost, rate, and sale price; safe-integer cents; duplicate tax-basis/filing/penalty markers; prepaid-tax double counting; rollback on insufficient cash; and recovery through `pay_estimated_tax`, `get_tax_forms`, or the named enabling tool.

## 5. Scope guardrails

Keep scope focused on agentic farming operations and system functionality — the farmer's home life and post-death succession planning are out of scope. Do not audit daily cash positioning, production depth, or marketing except where a tax election directly changes them. The lens is whether tax planning is live and economical.

## 6. Deliverables

Use one overall verdict: **Fully functional**, **Partially functional**, **Not functional**, or **Not verifiable**. Give separate technical-support and economic results. A source-only audit may establish a defect or an impossibility, but must not claim runtime success.

Write results to `prompt_results/agent-readiness-v6/tax-aware-farmer/`, never to an earlier audit folder. Include a `README.md` index, one document per section-3 stage, `findings-and-fixes.md`, and `verification.md`. Each stage needs an evidence matrix and the complete trace above. Rank findings as Critical (core-loop blocker, state corruption, harness crash, or money mint), High (advertised capability dead, materially misleading, economically exploitable, or major compliance gap), Medium (partial mechanic, hidden state, or material agent friction), or Low (localized schema/document/helper drift). Every finding needs an exact file/symbol fix and a proposed positive and negative regression scenario. Do not modify source, tests, catalogs, configuration, or `lat.md/` during the audit.

## Current implementation notes (post-remediation)

New/relevant symbols: `src/farmbench/engine/tax.ts#applyTaxElection`, `src/farmbench/engine/tax.ts#TAX_ELECTION_PREFIX`, `src/farmbench/engine/tax.ts#recordedTaxElectionAssetClass`.
Changed files: `src/farmbench/engine/tax.ts`, `src/farmbench/engine/finance/tax-audit-night.ts`, `src/farmbench/engine/finance-system.ts`, `src/farmbench/tools/registry/finance-tax.ts`.
Resolved since audit: TAX-03 - `close_period`, `get_balance_sheet`, `get_cash_flow_statement` are registered with engine callers; TAX-04 `applyPendingAssetSaleGains` posts machine/structure and land gains; basis recording is live via `recordPurchaseBasis` and `postTaxDepreciationNight`; TAX-01 (in part) - `set_tax_election` is public and records one asset-class election per crop year through `applyTaxElection`.
Still open (High): TAX-01 remainder - the agent still cannot choose expense-versus-depreciate or an asset cost; caller `expensingLimitCents`/`assetCostCents` are validated against recorded basis and then echoed as `ignoredArgs`.
Matching audit re-read: `prompt_results/agent-readiness-v6/tax-aware-farmer/findings-and-fixes.md`.
