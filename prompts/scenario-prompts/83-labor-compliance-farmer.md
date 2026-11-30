# Prompt: The labour-compliance farmer

You are auditing FarmBench for agentic readiness under **one narrow strategy: a paperwork-clean employer** whose edge is filings and protection — meeting minimum-wage and guest-worker deadlines, stocking PPE, and keeping employment penalties at zero. The purpose is to find out whether this narrower employment-compliance tech tree works end-to-end through the public tool surface over a full 365-day season — not whether the whole farming life works.

## 1. Read the design docs first, and only these

Read all non-test Markdown files directly under `lat.md/` (exclude `lat.md/tests/**` and `lat.md/.cache/**`), plus root `README.md` and `CHANGELOG.md`. Treat `lat.md/agent-readiness.md`, `lat.md/remediation-state.md`, `lat.md/code-quality-improvements.md`, `lat.md/tool-catalog.md`, `lat.md/tool-plumbing.md`, `lat.md/tools.md`, and `lat.md/navigation.md` as the current implementation map; do not read `plans/` or `deferred/`.

Work source-first. Form current findings before consulting any `agent-readiness*/`, `code-quality*/`, or sales/environmental audit. Prior reports may preserve finding IDs and suggest probes, but they cannot establish current status. Use `lat locate` or direct reads if semantic search is unavailable. Do not run `bun test`, the full check chain, or a live model provider. Record the seed, ruleset, opening scenario, and horizon for any evidence used. A minimal fixed-seed public-dispatcher probe is optional only with explicit operator authorization; otherwise mark runtime behavior as not re-probed. Committed artifacts are dated evidence, not proof that today's source still behaves identically.

Label every material claim **source-verified**, **committed-artifact**, **runtime-probed**, or **historical**. Source-derived arithmetic can prove an impossibility such as a bearing period exceeding the horizon, but it cannot prove that a dispatcher path succeeds.

Focus especially on:

- `lat.md/compliance-trade.md` — **Employment compliance and PPE**, **Compliance filings**, and **Records and logbooks**.
- `lat.md/machinery-labor.md` — **Labor**, **Hiring, morale, and comp**, and **Worker skill, authority, and standing rosters**.
- `lat.md/environmental-systems.md` — **Worker safety** and **Environmental readiness integration**.
- `lat.md/finance.md` — **Ledger**, **Night settlement**, and **Obligations, tax, and bankruptcy**; `lat.md/finance-night.md` — **Insurance and payroll**.
- `lat.md/community-welfare.md` — **Owner wellbeing** and **Owner work capacity**.
- `lat.md/scoring.md` — **NAV and outcomes** and **Optional NAV buckets and settlement posting**.
- `lat.md/scheduler.md` — **Capacity**, **Scheduling loop**, and **Supervisor hierarchy**.
- `lat.md/tool-catalog.md` — **Info, compliance, and systems** and **Machinery and labor**; `lat.md/tool-plumbing.md` — **System tool groups** and **Machinery and operations tools**.
- `lat.md/remediation-state.md` — **Agent-readiness v4 remediation sweep**; `lat.md/agent-readiness.md` and `lat.md/code-quality-improvements.md` only as current-map leads to re-check in source.

From these documents first, understand how the world, the four-phase/365-day phase clock, Night labour and payroll passes, and the public tool surface are supposed to work, and what a compliant employer is supposed to be able to do.

## 2. Adopt the persona

Adopt the perspective of an AI agent actually playing a full 365-day season through tool calls with the goal of running this penalty-free farm and turning a profit. Use a documented fixed seed and the public tool surface. The agent files every employment form on time, stocks PPE that measurably cuts Night injury rolls, and settles payroll inside deadlines. It does not develop skills, manage safety culture beyond PPE, or trade — employment paperwork is the whole edge, and unlike the worker-safety farmer (who manages exposure) it tests the filing path: deadlines, lateness math, and bounded follow-ups.

Record the seed, ruleset, opening scenario, and horizon for every artifact or authorized probe. Do not assume seed 1 profitability or generic reference profitability proves this persona. Work source-first and form current findings before consulting prior audits; prior reports are leads only. Do not run `bun test`, the full check chain, or a live model provider. Label every material claim **source-verified**, **committed-artifact**, **runtime-probed**, or **historical**; a source-only audit may establish a defect or impossibility, not runtime success.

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

1. **Orientation** — use `get_labour_compliance_status`, `get_safety_status`, `get_upcoming_obligations`, and `get_observation`; verify filing requirements, due days, filed records, PPE stock, hazard factor, wages payable, payroll deadline, and injury notices are visible before a deadline.
2. **Filings** — trace `file_labour_compliance` with `filingId`/`filing_id` for `minimum_wage_report` and `guest_worker_plan`; verify annual uniqueness, due-day lateness, immediate capped penalty posting, record IDs, and non-destructive rejection.
3. **Follow-ups** — trace `advanceLabourComplianceNight`; verify the bounded once-per-year follow-up on late records, `penalizedYears` persistence, Night caller, and absence of duplicate daily charges.
4. **PPE** — trace `buy_ppe` with `ppeId`/`ppe_id` and integer `quantity` for `respirator`, `gloves`, `goggles`, and `hearing`; verify stock caps, cash posting, hazard-factor composition, and measurable worker and owner injury-roll changes.
5. **Payroll** — trace `pay_payroll` with optional `amountCents`/`amount_cents`, Night `settleWorkerPay`, the seven-day deadline, workers-comp premium, and `payrollPenaltyNight`; verify partial payments, review withholding, due-date clearing, and once-only wage/penalty settlement.
6. **Scope limits** — verify the full-working-age assumption disables child-labour duties without hiding minimum-wage or guest-worker obligations, and that no caller can invent age-gated exemptions.
7. **Profit and repeatability** — complete on-time filings, PPE purchase, payroll, and a second annual cycle within the horizon; verify penalties/injuries and compliance costs reach cash or NAV, and separate technical support from economic viability.

## 4. Verify reality against intent in the codebase

Re-derive reality from current code. Start at `TOOL_REGISTRY`, follow `providerVisibleTools`/`exportToolSchemas`, `availableToolsForState`, `validateToolArgs`/`normalizeToolArgKeys`, and `invokeTool`, then trace handler → engine mutation → scheduler/Night → observation → ledger/scoring → invariants. Search for callers of every named helper. Check success and rejection/rollback paths, duplicate registrations, schema parity, caller-controlled economics, units and integer quantities, ID uniqueness, phase/horizon boundaries, and persistence across a tick. Use the current owner of a split or moved symbol rather than assuming an older aggregate file still contains it.

Keep scope focused on filings, PPE, and payroll compliance. Specifically verify:

- `src/farmbench/engine/labour-compliance.ts#LABOUR_FILING_REQUIREMENTS`, `src/farmbench/engine/labour-compliance.ts#fileLabourFiling`, `src/farmbench/engine/labour-compliance.ts#advanceLabourComplianceNight`, `src/farmbench/engine/labour-compliance.ts#labourFollowUpPenaltyCents`, and `src/farmbench/engine/compliance-system.ts#compliancePenaltyCents`.
- `src/farmbench/engine/labour-compliance.ts#PPE_PROFILES`, `src/farmbench/engine/labour-compliance.ts#buyPPE`, and `src/farmbench/engine/labour-compliance.ts#ppeHazardFactor`; verify every injury caller and whether stock quantity has any effect beyond presence.
- `src/farmbench/engine/labor.ts#settleWorkerPay` and `src/farmbench/engine/labor.ts#failedReviewWithholdingCents`; these symbols do not live in `labour-management.ts`.
- `src/farmbench/engine/labour-management.ts#PAYROLL_DEADLINE_DAYS`, `src/farmbench/engine/labour-management.ts#payrollPenaltyCents`, and `src/farmbench/engine/labour-management.ts#workersCompPremiumCents`.
- `src/farmbench/engine/safety.ts#evaluateWorkSafety`, `src/farmbench/engine/safety.ts#safetyHazardRate`, `src/farmbench/engine/safety.ts#recordSafetyIncident`, and `src/farmbench/engine/safety-system.ts#safetyIncidentRate`; verify the actual PPE-to-injury path.
- `src/farmbench/engine/labor-system.ts#createLaborSystem`, `src/farmbench/engine/labor-system.ts#runNightDomainPasses`, and `src/farmbench/engine/labor-system.ts#rollInjury`; compare owner-only and hired-crew paths.
- `src/farmbench/engine/finance/payroll-night.ts#payrollPenaltyNight`, `src/farmbench/tools/registry/labor-payroll.ts#laborPayrollToolEntries`, and `src/farmbench/tools/registry/compliance.ts#complianceToolEntries`; verify public names, domains, phases, aliases, schemas, and result codes.
- `src/farmbench/engine/observe.ts#buildObservation`, `src/farmbench/engine/observe-views.ts`, `src/farmbench/engine/ledger.ts#postLedgerEntry`, `src/farmbench/engine/scoring.ts#scoreFarmRun`, and `src/farmbench/engine/state/invariants.ts#assertStateInvariants`.

Across the loop, explicitly check caller-trusted filing dates or payroll amounts, integer PPE/pay quantities, duplicate filing/worker/notice IDs, shadow registrations, rejection rollback, penalty duplication, and recovery across the next tick and year boundary.

## 5. Scope guardrails

Keep scope focused on agentic farming operations and system functionality — the farmer's home life and post-death succession planning are out of scope. Do not audit skill development, safety exposure management, hiring-market timing, or marketing except where a filing decision directly changes them. The lens is whether employment compliance is live and economical.

## 6. Deliverables

Use one overall verdict: **Fully functional**, **Partially functional**, **Not functional**, or **Not verifiable**. Give separate technical-support and economic results. A source-only audit may establish a defect or an impossibility, but must not claim runtime success.

Write results to `prompt_results/agent-readiness-v6/labor-compliance-farmer/`, never to an earlier audit folder. Include a `README.md` index, one document per section-3 stage, `findings-and-fixes.md`, and `verification.md`. Each stage needs an evidence matrix and the complete trace above. Rank findings as Critical (core-loop blocker, state corruption, harness crash, or money mint), High (advertised capability dead, materially misleading, economically exploitable, or major compliance gap), Medium (partial mechanic, hidden state, or material agent friction), or Low (localized schema/document/helper drift). Every finding needs an exact file/symbol fix and a proposed positive and negative regression scenario. Do not modify source, tests, catalogs, configuration, or `lat.md/` during the audit.

## Current implementation notes (post-remediation)

New/relevant symbols: `src/farmbench/engine/workforce.ts#MAX_SPEND_AUTHORITY_CENTS`, `src/farmbench/engine/delegation.ts#FOREMAN_CRITICAL_OVERRIDE_MIN_SCORE`.
Changed files: `src/farmbench/engine/labor-system.ts`, `src/farmbench/engine/labour-compliance.ts`, `src/farmbench/engine/workforce.ts`, `src/farmbench/engine/finance-system.ts`.
Resolved since audit: The matching audit confirmed no finding resolved ('None confirmed'); all three findings were re-verified against current source.
Evidence: resolved items were checked against current `src/farmbench`; the dated audit's line numbers are leads only.
Re-audit guard: do not re-report the resolved items as open, and confirm the still-open item at its current symbol owner.
Still open: (High) F1 - an unfiled filing is charged twice by `advanceLabourComplianceNight` and `payrollPenaltyNight` using different dedup markers; F2/F3 remain Medium/Low.