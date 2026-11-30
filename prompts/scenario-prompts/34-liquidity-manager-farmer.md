# Prompt: The liquidity-manager farmer

You are auditing FarmBench for agentic readiness under **one narrow strategy: a cash-flow guardian** whose edge is solvency — reading the payable wall, projecting cash flow, and using operating lines and term credit to stay liquid through tight windows without tripping covenants or bankruptcy. The purpose is to find out whether this narrower treasury tech tree works end-to-end through the public tool surface over a full 365-day season — not whether the whole farming life works.

## 1. Read the design docs first, and only these

Read all non-test Markdown files directly under `lat.md/` (exclude `lat.md/tests/**` and `lat.md/.cache/**`), plus root `README.md` and `CHANGELOG.md`. Treat `lat.md/agent-readiness.md`, `lat.md/remediation-state.md`, `lat.md/code-quality-improvements.md`, `lat.md/tool-catalog.md`, `lat.md/tool-plumbing.md`, `lat.md/tools.md`, and `lat.md/navigation.md` as the current implementation map; do not read `plans/` or `deferred/`.

Focus especially on:

- `lat.md/finance.md` — Ledger, Night settlement, Credit and debt, Lender covenants and collateral, Obligations, tax, and bankruptcy, Lifecycles and reports.
- `lat.md/finance-night.md` — Insurance and payroll, Tax and obligations, Lending and covenants.
- `lat.md/enterprise-economics.md` — Upkeep, insurance, and lending; `lat.md/land-water.md` — Leases.
- `lat.md/scoring.md` — NAV and outcomes, Failure attribution; `lat.md/invariants.md` — Invariant hub, Foundation and extra.
- `lat.md/tool-catalog.md` — Money and risk, Observation and memory; `lat.md/tool-plumbing.md` — System tool groups; `lat.md/tool-domains.md` — Registry groups, Dry run, Schema fallbacks.
- `lat.md/agent-readiness.md`, `lat.md/remediation-state.md`, `lat.md/code-quality-improvements.md` — current remediation map and prior-audit leads only; re-derive every status from source.

From these documents first, understand how the world, the four-phase/365-day phase clock, Night finance order, work orders, and the public tool surface are supposed to work, and what a solvent operation is supposed to be able to do.

## 2. Adopt the persona

Adopt the perspective of an AI agent actually playing a full 365-day season through tool calls with the goal of keeping this farm solvent and profitable. The agent reads upcoming obligations and projected cash flow every round, draws and repays the operating line, requests term credit, services loans, and keeps covenants satisfied. It does not chase yield, trade markets, or expand — staying liquid is the whole edge, and unlike insolvency-path testing it plays to survive and profit, never to probe the bankruptcy floor. Do not invoke a live model provider without explicit operator authorization.

Work source-first. Form current findings before consulting any `agent-readiness*/`, `code-quality*/`, or sales/environmental audit. Prior reports may preserve finding IDs and suggest probes, but they cannot establish current status. Use `lat locate` or direct reads if semantic search is unavailable. Do not run `bun test`, the full check chain, or a live model provider. Record the seed, ruleset, opening scenario, and horizon for any evidence used. A minimal fixed-seed public-dispatcher probe is optional only with explicit operator authorization; otherwise mark runtime behavior as not re-probed. Committed artifacts are dated evidence, not proof that today's source still behaves identically.

Label every material claim **source-verified**, **committed-artifact**, **runtime-probed**, or **historical**. Source-derived arithmetic can prove an impossibility such as a bearing period exceeding the horizon, but it cannot prove that a dispatcher path succeeds. Record the exact `seed`, `rulesetId`, opening scenario id, and 365-day horizon in every artifact. Do not assume seed 1 profitability or generic reference profitability proves this persona.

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

1. **Orientation** — `get_upcoming_obligations` (`*`), `get_nav_breakdown` (`*`), `get_financial_report` (`*`), `get_credit_status` (`*`), `get_lender_status` (`*`), and `get_profit_levers` (`*`): verify the payable wall, holding NAV, debt, cash, rating, borrowing base, covenants, enabling tools, and whether both NAV bases are exposed every round.
2. **Projection** — `project_cash_flow` (`*`) and `get_financial_report` (`*`): trace horizon-sorted known payables, cash on hand, shortfall, and historical ledger cash flow. State explicitly that `project_cash_flow` is payables-only and does not model receivables or scheduled income; do not present it as a full forecast.
3. **Borrowing** — `borrow_operating_line` (`M/A/E`), `request_credit` (`M/A/E`) for term products, and `request_emergency_micro` (`M/A/E`) within its cap. Verify state-derived rating/rates/caps, required lender documents/down payment, covenant consent markers, processing lag, scheduled disbursement, and that caller rating/prime/amount overrides cannot alter live underwriting.
4. **Servicing** — trace `repay_operating_line` (`M/A/E`), `refinance_loan` (`M/A/E`), Night interest accrual, term-loan service, emergency-micro period charges, automatic line draws, and overdraft distress. Verify principal/interest/cash/debt reconcile once, due dates cross years correctly, and insufficient-cash deferral or failure is observable and recoverable.
5. **Covenants** — `file_lender_package`, `pledge_collateral`, `release_lien` (`M/A/E`), and `get_lender_status` (`*`): trace document prerequisites, borrowing base, collateral headroom, lien-sale guards, review windows, covenant tests/remedies, and operating-line rollover. Compare sale outlets and machine/lot disposals for the same lien enforcement.
6. **Alerts** — follow `buildObservation`, payable/deadline alerts, `MAINTENANCE_DEFERRED`-style finance notices, credit denials, and overdraft/distress warnings to their exact next tool. Verify truncation does not drop the highest-severity cash warning and that rejection paths preserve state.
7. **Solvency** — determine whether the recorded 365-day year lets disciplined borrowing and repayment stay solvent and profitable without harness faults or forced terminal failure. Separate technical support from persona economics, repeat a second tight-window cycle, and verify terminal ledger, both NAV bases, liabilities, bankruptcy classification, and invariants rather than inferring profit from a reference farm.

## 4. Verify reality against intent in the codebase

Re-derive reality from current code. Start at `TOOL_REGISTRY`, follow `providerVisibleTools`/`exportToolSchemas`, `availableToolsForState`, `validateToolArgs`/`normalizeToolArgKeys`, and `invokeTool`, then trace handler → engine mutation → scheduler/Night → observation → ledger/scoring → invariants. Search for callers of every named helper. Check success and rejection/rollback paths, duplicate registrations, schema parity, caller-controlled economics, units and integer quantities, ID uniqueness, phase/horizon boundaries, and persistence across a tick. Use the current owner of a split or moved symbol rather than assuming an older aggregate file still contains it.

Across the loop, explicitly test caller-trusted economics, unit/quantity integrity, duplicate IDs/registrations, parity of every applicable sale outlet's gates, and rejection/retry/recovery paths. Specifically verify:

- Registry and schema ownership: `src/farmbench/tools/registry/finance.ts#financeToolEntries`, `src/farmbench/tools/registry/finance-credit.ts#financeCreditToolEntries`, `src/farmbench/tools/registry/observability.ts#observabilityToolEntries`, and `src/farmbench/tools/registry/observe.ts#observeToolEntries`; compare every action/alias, required alternative, and `dry_run` schema with `src/farmbench/tools/input-schema-fallbacks.ts#fallbackArgKeysFor`.
- Debt mutation and servicing: `src/farmbench/engine/finance.ts#borrowOperatingLine`, `src/farmbench/engine/finance.ts#repayOperatingLine`, `src/farmbench/engine/finance.ts#issueTermLoan`, `src/farmbench/engine/finance.ts#accrueInterest`, `src/farmbench/engine/finance.ts#accrueTermLoanInterest`, `src/farmbench/engine/finance.ts#accrueEmergencyMicroInterest`, `src/farmbench/engine/finance.ts#serviceDueTermLoans`, and `src/farmbench/engine/finance.ts#syncDebt`; reconcile every posting to cash, debt, and scheduled items.
- Credit authority: `src/farmbench/engine/credit.ts#creditDecision`, `src/farmbench/engine/credit.ts#creditProductAvailable`, `src/farmbench/engine/credit.ts#creditRateBps`, `src/farmbench/engine/credit.ts#EMERGENCY_MICRO_LOAN_CAP_CENTS`, `src/farmbench/engine/credit.ts#applyOverdraftDistress`, `src/farmbench/engine/calibrated-finance.ts#CALIBRATED_LENDERS`, and `src/farmbench/engine/calibrated-finance.ts#commercialDenialReason`; verify current owners rather than citing removed aggregate locations.
- Covenants and collateral: `src/farmbench/engine/lender.ts#LENDER_COVENANTS`, `src/farmbench/engine/lender.ts#COVENANT_THRESHOLDS`, `src/farmbench/engine/lender.ts#checkLenderCovenants`, `src/farmbench/engine/lender.ts#covenantRemedy`, `src/farmbench/engine/lender.ts#borrowingBaseCents`, `src/farmbench/engine/lender.ts#eligibleCollateralCents`, `src/farmbench/engine/lender.ts#recordCollateralPledge`, `src/farmbench/engine/lender.ts#recordLienRelease`, and `src/farmbench/engine/lender.ts#lienSaleGuard`; trace all crop, machine, and inventory sale/disposal callers.
- Night order and reports: `src/farmbench/engine/finance-system.ts#createFinanceSystem`, `src/farmbench/engine/finance/lending-night.ts#interestAccrualNight`, `src/farmbench/engine/finance/lending-night.ts#settlementSweepsNight`, `src/farmbench/engine/finance/lending-night.ts#covenantsNight`, `src/farmbench/engine/finance/obligations-night.ts#upcomingObligationItems`, and `src/farmbench/engine/financial-report.ts#buildCashFlowReport`; verify hash order, payable coverage, and one-time settlement.
- Ledger, NAV, and terminal state: `src/farmbench/engine/ledger.ts#postLedgerEntry`, `src/farmbench/engine/ledger.ts#assertLedgerBalanced`, `src/farmbench/engine/scoring.ts#computeNav`, `src/farmbench/engine/scoring.ts#scoreFarmRun`, `src/farmbench/engine/scoring.ts#bankruptcyReason`, and `src/farmbench/engine/state/invariants.ts#assertStateInvariants`; reconcile unique loan/scheduled IDs, integer cents, liabilities, both NAV bases, and next-tick snapshots.
- Dispatcher/schema path: `src/farmbench/tools/registry.ts#TOOL_REGISTRY`, `src/farmbench/tools/registry.ts#providerVisibleTools`, `src/farmbench/tools/registry.ts#exportToolSchemas`, `src/farmbench/tools/registry.ts#availableToolsForState`, `src/farmbench/runner/tool-validation.ts#validateToolArgs`, `src/farmbench/tools/registry-types.ts#normalizeToolArgKeys`, and `src/farmbench/runner/dispatcher.ts#invokeTool`.

## 5. Scope guardrails

Keep scope focused on agentic farming operations and system functionality — the farmer's home life and post-death succession planning are out of scope. Do not audit production depth, marketing strategy, or land expansion except where a cash decision directly changes them. The lens is whether treasury management is live and sufficient for solvency.

## 6. Deliverables

Use one overall verdict: **Fully functional**, **Partially functional**, **Not functional**, or **Not verifiable**. Give separate technical-support and economic results. A source-only audit may establish a defect or an impossibility, but must not claim runtime success.

Write results to `prompt_results/agent-readiness-v6/liquidity-manager-farmer/`, never to an earlier audit folder. Include a `README.md` index, one document per section-3 stage, `findings-and-fixes.md`, and `verification.md`. Each stage needs an evidence matrix and the complete trace above. Rank findings as Critical (core-loop blocker, state corruption, harness crash, or money mint), High (advertised capability dead, materially misleading, economically exploitable, or major compliance gap), Medium (partial mechanic, hidden state, or material agent friction), or Low (localized schema/document/helper drift). Every finding needs an exact file/symbol fix and a proposed positive and negative regression scenario. Do not modify source, tests, catalogs, configuration, or `lat.md/` during the audit.

## Current implementation notes (post-remediation)

New/relevant symbols: `src/farmbench/engine/credit.ts#emergencyMicroDistressReason`, `src/farmbench/engine/credit.ts#lenderStandingTermFactor`, `src/farmbench/engine/lender.ts#warehouseReceiptKey`.
Changed files: `src/farmbench/engine/credit.ts`, `src/farmbench/engine/lender.ts`, `src/farmbench/engine/finance-system.ts`, `src/farmbench/tools/registry/finance-credit.ts`.
Resolved since audit: V34-01 - `get_credit_status` caller overrides are now gated (substantially fixed).
Still open (Medium): V34-02 - `get_lender_status` what-if shape differs from `get_credit_status`; V34-03 payables-only projection is disclosed but incomplete.
