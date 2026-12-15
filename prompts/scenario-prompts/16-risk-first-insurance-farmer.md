# Prompt: The risk-first / insurance-and-survival farmer

You are auditing FarmBench for agentic readiness under **one narrow strategy: a defensive farmer** whose priority is surviving shocks rather than maximizing yield — buying crop and non-crop insurance, filing losses and appeals on time, using disaster aid and emergency playbooks, managing upkeep/debt, and keeping the payable wall paid. The purpose is to find out whether this narrower risk-management loop works end-to-end through the public tool surface over a full 365-day season — not whether the whole farming life works.

## 1. Read the design docs first, and only these

Read all non-test Markdown files directly under `lat.md/` (exclude `lat.md/tests/**` and `lat.md/.cache/**`), plus root `README.md` and `CHANGELOG.md`. Treat `lat.md/tool-catalog.md`, `lat.md/tool-plumbing.md`, and `lat.md/tools.md` as the current implementation map (`lat.md/agent-readiness.md`, `lat.md/remediation-state.md`, `lat.md/code-quality-improvements.md`, and `lat.md/navigation.md` are absent from this checkout); do not read `plans/` or `deferred/`.

Work source-first. Form current findings before consulting any `agent-readiness*/`, `code-quality*/`, or sales/environmental audit. Prior reports may preserve finding IDs and suggest probes, but they cannot establish current status. Use `lat locate` or direct reads if semantic search is unavailable. Do not run `bun test`, the full check chain, or a live model provider. Record the seed, ruleset, opening scenario, and horizon for any evidence used. A minimal fixed-seed public-dispatcher probe is optional only with explicit operator authorization; otherwise mark runtime behavior as not re-probed. Committed artifacts are dated evidence, not proof that today's source still behaves identically.

Label every material claim **source-verified**, **committed-artifact**, **runtime-probed**, or **historical**. Source-derived arithmetic can prove an impossibility such as a bearing period exceeding the horizon, but it cannot prove that a dispatcher path succeeds.

Focus especially on:

- `lat.md/information-programs.md` — Programs; Insurance; Insolvency and support; Information dating.
- `lat.md/events-markets.md` and `lat.md/weather.md` — Events, magnitude and breadth, forecasts, extremes, and work windows.
- `lat.md/runner-scripts.md` — Emergency response playbooks; Whole-farm planning and budgeting.
- `lat.md/enterprise-economics.md` — Upkeep, insurance, and lending.
- `lat.md/finance.md`, `lat.md/finance-night.md`, and `lat.md/scoring.md` — obligations, credit, tax, bankruptcy, Night settlement, and terminal outcomes.
- `lat.md/compliance-trade.md` and `lat.md/environmental-systems.md` — filings, worker safety, spills, waste, and incident exposure.
- `lat.md/error-model.md` and `lat.md/tool-catalog.md` — stable claim/program result codes and current insurance/program/emergency/finance groups.
- `lat.md/agent-readiness.md` (absent from this checkout), `lat.md/remediation-state.md` (absent from this checkout), and `lat.md/code-quality-improvements.md` (absent from this checkout) — current fail-closed validation, state-derived evidence, and observation leads.

Understand which losses are state-backed, when notices and payments settle, and how a defensive agent can recover from a denied or late claim without mistaking a notice for coverage.

## 2. Adopt the persona

Adopt the perspective of an AI agent actually playing a full 365-day season through tool calls with the goal of ending solvent and turning a small profit. Use a fixed seed (for example `--seed 1`) and the public tool surface; do not invoke a live model provider without explicit operator authorization. The agent buys appropriate policies, keeps upkeep and payables current, watches event and forecast notices, files crop/loss claims within the applicable windows, appeals denials, claims prevented planting and disaster aid, opens and responds to incidents, and avoids bankruptcy. It does not optimize high-input yields or build new enterprises except where a policy requires them.

Work source-first and treat prior audits only as leads. Record the exact seed, ruleset, opening scenario, and 365-day horizon in the audit header and every evidence matrix. Do not assume seed 1 profitability or generic reference profitability proves this persona.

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

1. **Orientation** — `get_insurance_status`, `get_upcoming_obligations`, `project_cash_flow`, `get_climate`, `get_weather_forecast`, `manage_work_windows`, `get_events`, and `get_profit_levers`. Verify actual deadlines, payable horizons, event stages, and named enabling tools.
2. **Coverage** — `enroll_insurance`, `enroll_non_crop_policy`, `renew_non_crop_policy`, and `file_acreage_report`; verify crop profile/APH derivation, sales-closing and acreage deadlines, asset-backed non-crop policies, premiums/subsidies, and lapse/re-enrollment behavior.
3. **Prevention and obligations** — `get_upkeep`, `complete_upkeep`, `defer_upkeep`, `pay_payroll`, `file_tax_return`, `file_labour_compliance`, `buy_ppe`, and lender/security tools; verify that preventive spending and filings change realized risk or penalties rather than only recording intent.
4. **Incident response** — `open_incident`, `respond_to_incident`, and `get_incident_status`; verify exact playbook actions, cash costs, deadlines, containment, asset effects, one unmitigated-loss charge per missed deadline, and recovery after escalation.
5. **Claims and aid** — `report_crop_loss`, `claim_prevented_planting`, `appeal_insurance_denial`, `claim_non_crop_loss`, `claim_disaster_aid`, and `apply_grant`; verify event/policy/asset evidence, notice windows, required documents, deduplication, denial codes, and the actual Night caller for prevented-planting settlement.
6. **Settlement and solvency** — trace premiums, indemnities, appeal payments, grant receivables, rent/payroll/tax, `get_fsa_payment`, liquidation priority, and debt discharge. Confirm cash/receivable/NAV changes occur once and that bankruptcy gates stop further mutation safely.
7. **Outcome and repeatability** — run the defensive loop through day 365, including a denied/late claim and an unmitigated incident, then verify solvency, result-code reachability, invariant durability, and a second policy/claim cycle. Report economic survival separately from technical support.

## 4. Verify reality against intent in the codebase

Re-derive reality from current code. Start at `TOOL_REGISTRY`, follow `providerVisibleTools`/`exportToolSchemas`, `availableToolsForState`, `validateToolArgs`/`normalizeToolArgKeys`, and `invokeTool`, then trace handler → engine mutation → scheduler/Night → observation → ledger/scoring → invariants. Search for callers of every named helper. Check success and rejection/rollback paths, duplicate registrations, schema parity, caller-controlled economics, units and integer quantities, ID uniqueness, phase/horizon boundaries, and persistence across a tick. Use the current owner of a split or moved symbol rather than assuming an older aggregate file still contains it.

Specifically verify:

- `src/farmbench/tools/registry/insurance.ts#insuranceToolEntries`, `src/farmbench/tools/registry/disaster-aid.ts#disasterAidToolEntries`, `src/farmbench/tools/registry/programs.ts#programsToolEntries`, and `src/farmbench/tools/registry/emergency-response.ts#emergencyResponseToolEntries` — verify exact actions, phases, aliases, required alternatives, and rejection data against current schemas.
- `src/farmbench/engine/insurance-engine.ts#createInsurancePolicy`, `src/farmbench/engine/insurance-engine.ts#indemnityCents`, `src/farmbench/engine/insurance-engine.ts#reportCropLossNotice`, `src/farmbench/engine/insurance-engine.ts#cropClaimReadiness`, `src/farmbench/engine/insurance-engine.ts#insuranceAppealDecision`, and `src/farmbench/engine/insurance-engine.ts#settleDuePreventedPlanting` — trace state-derived APH/prices, timely/documented claims, adjuster holds, appeals, and the live settlement caller.
- `src/farmbench/engine/non-crop-insurance.ts#encodeNonCropPolicy`, `src/farmbench/engine/non-crop-insurance.ts#decodeNonCropPolicy`, `src/farmbench/engine/non-crop-insurance.ts#claimNoticeMet`, `src/farmbench/engine/non-crop-insurance.ts#claimPayoutCents`, and `src/farmbench/engine/non-crop-insurance.ts#resolveNonCropLoss` — prove policy limits, coinsurance, lapse, and incident/event/book-value evidence cannot be overridden by caller loss labels.
- `src/farmbench/engine/emergency-response.ts#INCIDENT_PLAYBOOKS`, `src/farmbench/engine/emergency-response.ts#openIncident`, `src/farmbench/engine/emergency-response.ts#respondToIncident`, `src/farmbench/engine/emergency-response.ts#advanceIncidentsNight`, and `src/farmbench/engine/emergency-response.ts#incidentAlerts` — check action id parity, duplicate responses, escalation cost, loss posting, alerts, and invariant-bounded incident records.
- `src/farmbench/engine/disaster-aid.ts#evaluateDisasterAid`, `src/farmbench/engine/programs.ts#evaluateExtendedProgram`, `src/farmbench/engine/programs.ts#acreageReportKey`, and `src/farmbench/tools/registry/finance.ts#financeToolEntries` — verify event linkage, documents, acre caps, shared pools, dedupe keys, receivable lag, and caller-independent eligibility.
- `src/farmbench/engine/finance/insurance-night.ts#insuranceBillingNight`, `src/farmbench/engine/finance/insurance-night.ts#insuranceSettlementNight`, `src/farmbench/engine/finance/obligations-night.ts#upcomingObligationItems`, `src/farmbench/engine/finance/obligations-night.ts#leaseRentNight`, and `src/farmbench/engine/finance-system.ts#createFinanceSystem` — reconcile the payable wall with actual Night postings and failure candidates.
- `src/farmbench/engine/fsa.ts#liquidationPriority`, `src/farmbench/engine/fsa.ts#debtDischarge`, `src/farmbench/engine/scoring.ts#bankruptcyReason`, `src/farmbench/engine/scoring.ts#terminalSettlementPayout`, and `src/farmbench/runner/dispatcher.ts#invokeTool` — verify insolvency recovery and terminal mutation guards.
- `src/farmbench/engine/observe.ts#buildObservation`, `src/farmbench/engine/observe-alerts.ts#noticeEnablingTool`, `src/farmbench/tools/tool-codes.ts#TOOL_RESULT_CODES`, and `src/farmbench/runner/dispatcher.ts#invokeTool` — check deadline visibility, typed validation versus harness faults, non-destructive retries, duplicate IDs, and persistence across the next tick/year boundary.

## 5. Scope guardrails

Keep scope focused on agentic farming operations and system functionality — the farmer's home life and post-death succession planning are out of scope. Owner illness/retirement/succession narratives stay out; only operational coverage and solvency matter. Do not deeply audit crop/livestock production physics except where they trigger an insurable loss.

## 6. Deliverables

Use one overall verdict: **Fully functional**, **Partially functional**, **Not functional**, or **Not verifiable**. Give separate technical-support and economic results. A source-only audit may establish a defect or an impossibility, but must not claim runtime success.

Write results to `prompt_results/agent-readiness-v6/risk-first-insurance-farmer/`, never to an earlier audit folder. Include a `README.md` index, one document per section-3 stage, `findings-and-fixes.md`, and `verification.md`. Each stage needs an evidence matrix and the complete trace above. Rank findings as Critical (core-loop blocker, state corruption, harness crash, or money mint), High (advertised capability dead, materially misleading, economically exploitable, or major compliance gap), Medium (partial mechanic, hidden state, or material agent friction), or Low (localized schema/document/helper drift). Every finding needs an exact file/symbol fix and a proposed positive and negative regression scenario. Do not modify source, tests, catalogs, configuration, or `lat.md/` during the audit.

## Current implementation notes (post-remediation)

New/relevant symbols: `src/farmbench/engine/emergency-response.ts#MAX_UNMITIGATED_LOSSES`, `src/farmbench/engine/emergency-response.ts#REPLANT_SEED_UNITS`, `src/farmbench/engine/emergency-response.ts#REPLANT_YIELD_FACTOR`, `src/farmbench/engine/insurance-engine.ts#indemnityCentsFromPolicy`.
Changed files: `src/farmbench/engine/emergency-response.ts`, `src/farmbench/engine/finance/insurance-night.ts`, `src/farmbench/engine/insurance-engine.ts`, `src/farmbench/tools/registry/insurance.ts`.
Resolved since audit: F16-01 (state-derived claim documents) is fixed and re-verified; F16-02 is resolved because `advanceIncidentsNight` now charges per missed deadline (up to `MAX_UNMITIGATED_LOSSES`) using deadline once-keys.
Still open: none reproduced in current source; re-check the seven-stage loop rather than assuming a defect.
