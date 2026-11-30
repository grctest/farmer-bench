# Prompt: The hands-off delegator farmer

You are auditing FarmBench for agentic readiness under **one narrow strategy: an absentee-by-design manager** whose edge is trust with guardrails — setting foreman autonomy, review thresholds, and auto-verification so most work completes correctly without daily oversight. The purpose is to find out whether this narrower delegation tech tree works end-to-end through the public tool surface over a full 365-day season — not whether the whole farming life works.

## 1. Read the design docs first, and only these

Read all non-test Markdown files directly under `lat.md/` (exclude `lat.md/tests/**` and `lat.md/.cache/**`), plus root `README.md` and `CHANGELOG.md`. Treat `lat.md/agent-readiness.md`, `lat.md/remediation-state.md`, `lat.md/code-quality-improvements.md`, `lat.md/tool-catalog.md`, `lat.md/tool-plumbing.md`, `lat.md/tools.md`, and `lat.md/navigation.md` as the current implementation map; do not read `plans/` or `deferred/`.

Work source-first. Form current findings before consulting any `agent-readiness*/`, `code-quality*/`, or sales/environmental audit. Prior reports may preserve finding IDs and suggest probes, but they cannot establish current status. Use `lat locate` or direct reads if semantic search is unavailable. Do not run `bun test`, the full check chain, or a live model provider. Record the seed, ruleset, opening scenario, and horizon for any evidence used. A minimal fixed-seed public-dispatcher probe is optional only with explicit operator authorization; otherwise mark runtime behavior as not re-probed. Committed artifacts are dated evidence, not proof that today's source still behaves identically.

Label every material claim **source-verified**, **committed-artifact**, **runtime-probed**, or **historical**. Source-derived arithmetic can prove an impossibility such as a bearing period exceeding the horizon, but it cannot prove that a dispatcher path succeeds.

Focus especially on:

- `lat.md/machinery-labor.md` — Labor, Hiring, morale, and comp, Worker performance and coaching, Worker skill, authority, and standing rosters.
- `lat.md/scheduler.md` — Work orders, Scheduling loop, Carry-over and resume, Supervisor hierarchy, Crew capacity caveat.
- `lat.md/community-welfare.md` — Owner wellbeing, Owner work capacity.
- `lat.md/finance.md`, `lat.md/finance-night.md` — Ledger, Night settlement, Insurance and payroll.
- `lat.md/scoring.md`, `lat.md/invariants.md` — NAV and outcomes, Rankability and validity gates, Invariant hub, Foundation and extra.
- `lat.md/tool-domains.md`, `lat.md/tool-catalog.md`, `lat.md/tool-plumbing.md` — Registry groups, Schema fallbacks, Argument normalization, Machinery and operations tools.
- `lat.md/agent-readiness.md`, `lat.md/remediation-state.md`, `lat.md/code-quality-improvements.md` — Current implementation leads, never substitutes for source.

From these documents first, understand how the world, the four-phase/365-day phase clock, Night delegation passes, and the public tool surface are supposed to work, and what a delegated operation is supposed to be able to do.

## 2. Adopt the persona

Adopt the perspective of an AI agent actually playing a full 365-day season through tool calls with the goal of running this self-running farm and turning a profit. Use a fixed recorded seed (for example `--seed 1`), the recorded ruleset and opening scenario, and the public tool surface; do not invoke a live model provider without explicit operator authorization. The agent promotes a foreman, sets autonomy and review thresholds, allows auto-verification of routine work, coaches or warns on drift, and steps in only on critical failures. It does not hire for depth, train skills, or manage production directly — delegation calibration is the whole edge, and unlike the large-crew farmer (who manages many hands and foremen) it tests the autonomy dial on a small crew: how much trust, and at what cost when it breaks.

Work source-first. Form current findings before consulting any `agent-readiness*/`, `code-quality*/`, or sales/environmental audit; prior reports are leads only. Do not run `bun test`, the full check chain, or a live model provider. Record the seed, ruleset, opening scenario, and 365-day horizon for every evidence item. A minimal fixed-seed public-dispatcher probe requires explicit operator authorization; otherwise mark runtime behavior as not re-probed. Label every material claim **source-verified**, **committed-artifact**, **runtime-probed**, or **historical**. Neither seed 1 profitability nor generic reference profitability establishes this persona's profitability; report technical support and economic viability separately.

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

1. **Orientation** — use `get_org_chart`, `get_task_queue`, `get_delegation_status`, `get_worker_performance`, `get_action_capacity`, and `get_observation` to discover supervisors, direct reports, task status, review backlog, quality/reliability, spend authority, and owner capacity. Verify that write-side delegation tools unlock only after a real hire and that reads do not imply a hierarchy the state lacks.
2. **Foreman setup** — hire with `hire_worker role=foreman` or use `promote_worker`, then `assign_report` to build a bounded org tree. Trace employment, role, manager seams, span-of-control limits, cycle rejection, and enabling-tool hints; verify no ordinary hand can become a supervisor through a caller label alone.
3. **Autonomy policy** — `set_autonomy_policy` must bind a 0..1 `reviewThreshold` and `autoVerify` to an employed foreman. Trace `taskReviewScore` and prove how the threshold interacts with worker performance, prior delegation quality, criticality, and owner supervision before Night auto-verification.
4. **Delegation** — `assign_task` and `delegate_work_order` must validate worker employment, fatigue/injury, qualification, manager authority, task allowlists, and spend limits. Verify proposed-to-queued work orders, delegated-hand preference, `APPROVAL_REQUIRED`, foreman blocks on spray/harvest, scheduler reassignment, and real fuel/wear/pay settlement.
5. **Review** — use `verify_task`, `report_task_blocker`, `request_task_clarification`, `refuse_task`, and `reinstruct_task` to close or recover the review loop. Verify terminal-task rejection, manager-only review, instruction re-scoring, `coach_worker`/`warn_worker` bounds, rolling performance updates, and distinct reliability/performance/delegation-quality metrics.
6. **Failure modes** — trace `advanceDelegationNight`, critical unreviewed failure, withheld pay, notices, and performance scoring. Exercise owner-unavailable recovery through `assign_task`, `delegate_work_order`, `rest_until_fit`, and urgent hiring; verify that blocked capabilities, hired-cover prerequisites, and urgency premiums are observable and non-destructive.
7. **Profit** — compare calibrated autonomy with blind trust under the same fixed seed through task quality, rework, withheld wages, urgency cover, scheduler capacity, and sales/NAV. Verify a second delegation/review cycle, year-boundary task retention, hierarchy/task invariants, and terminal settlement without assuming profitability.

## 4. Verify reality against intent in the codebase

Re-derive reality from current code. Start at `TOOL_REGISTRY`, follow `providerVisibleTools`/`exportToolSchemas`, `availableToolsForState`, `validateToolArgs`/`normalizeToolArgKeys`, and `invokeTool`, then trace handler → engine mutation → scheduler/Night → observation → ledger/scoring → invariants. Search for callers of every named helper. Check success and rejection/rollback paths, duplicate registrations, schema parity, caller-controlled economics, units and integer quantities, ID uniqueness, phase/horizon boundaries, and persistence across a tick. Use the current owner of a split or moved symbol rather than assuming an older aggregate file still contains it.

Specifically verify:

- Registry and dispatcher parity through `src/farmbench/tools/registry.ts#TOOL_REGISTRY`, `src/farmbench/tools/registry.ts#providerVisibleTools`, `src/farmbench/tools/registry.ts#exportToolSchemas`, `src/farmbench/tools/registry.ts#availableToolsForState`, `src/farmbench/runner/tool-validation.ts#validateToolArgs`, `src/farmbench/tools/registry-types.ts#normalizeToolArgKeys`, and `src/farmbench/runner/dispatcher.ts#invokeTool`. Check exact phase/domain, aliases, generated fallback keys, and the single registration of `get_delegation_status`; reject shadow or duplicate entries.
- Hierarchy and policy through `src/farmbench/tools/registry/delegation.ts#delegationToolEntries`, `src/farmbench/tools/registry/labor.ts#laborToolEntries`, `src/farmbench/engine/delegation.ts#canSupervise`, `src/farmbench/engine/delegation.ts#orgChart`, `src/farmbench/engine/delegation.ts#assignReport`, `src/farmbench/engine/delegation.ts#assertOrgHierarchy`, and `src/farmbench/engine/worker-performance.ts#setAutonomyPolicy`. Verify first-hire availability, foreman role checks, manager/span/cycle guards, and policy persistence.
- Auto-verification through `src/farmbench/engine/worker-performance.ts#taskReviewScore`, `src/farmbench/engine/worker-performance.ts#performanceScore`, `src/farmbench/engine/worker-performance.ts#delegationQuality`, `src/farmbench/engine/worker-performance.ts#advanceWorkerPerformanceNight`, and `src/farmbench/engine/delegation.ts#advanceDelegationNight`. Verify exact threshold math, critical-only behaviour, owner exclusion, one-time scoring, and failure ordering before payroll.
- Delegated work through `src/farmbench/engine/delegation.ts#delegateWorkOrder`, `src/farmbench/engine/delegation.ts#foremanCanAssign`, `src/farmbench/engine/delegation.ts#FOREMAN_BLOCKED_OPERATIONS`, `src/farmbench/engine/workforce.ts#withinSpendAuthority`, `src/farmbench/engine/workforce.ts#setSpendLimit`, and `src/farmbench/engine/scheduler/index.ts#operatorQualifiedForOperation`. Verify worker/order IDs, status transitions, acreage-based authority, qualification, and that the scheduler owns execution rather than the delegation helper.
- Task lifecycle through `src/farmbench/tools/registry/labor.ts#laborToolEntries`, `src/farmbench/engine/task-assignments.ts#planChore`, `src/farmbench/engine/task-assignments.ts#gradeTaskWork`, `src/farmbench/engine/task-assignments.ts#reliabilityScoreFor`, `src/farmbench/engine/delegation.ts#verifyTask`, `src/farmbench/engine/delegation.ts#reinstructTask`, and `src/farmbench/engine/labor.ts#failedReviewWithholdingCents`. Verify instruction quality, hours/pay units, terminal-state guards, reviewer authority, duplicate task/audit IDs, and bounded message/record retention.
- Scheduler and Night effects through `src/farmbench/engine/scheduler/index.ts#runScheduler`, `src/farmbench/engine/scheduler/index.ts#postWorkOrderCosts`, `src/farmbench/engine/labor-system.ts#createLaborSystem`, and `src/farmbench/engine/labor-system.ts#runNightDomainPasses`. Verify delegated-hand preference and reassignment notices, real progress/fuel/wear, failed-review withholding, and no double Night advance.
- Observation and conduct through `src/farmbench/tools/registry/labor-performance.ts#laborPerformanceToolEntries`, `src/farmbench/engine/worker-performance.ts#workerPerformanceReport`, `src/farmbench/engine/wellbeing-system.ts#isOwnerUnavailable`, `src/farmbench/engine/wellbeing-system.ts#ownerRecoveryGuidance`, `src/farmbench/engine/observe.ts#buildObservation`, `src/farmbench/runner/conduct.ts#deriveConductProfile`, and `src/farmbench/runner/rankability.ts#verificationRankabilityConsequence`. Verify owner alternatives, actionable alerts, and the live producer for rankability verification telemetry.
- Settlement and durability through `src/farmbench/engine/ledger.ts#postLedgerEntry`, `src/farmbench/engine/ledger.ts#accountBalanceCents`, `src/farmbench/engine/scoring.ts#scoreFarmRun`, `src/farmbench/engine/state/invariants.ts#assertStateInvariants`, and `src/farmbench/engine/state/invariants-extra.ts#assertDelegationState`. Verify pay, rework, urgency premiums, and withheld wages reach cash/NAV once and survive retries, phase changes, and year boundaries.

## 5. Scope guardrails

Keep scope focused on agentic farming operations and system functionality — the farmer's home life and post-death succession planning are out of scope. Do not audit hiring-market depth, skill training, production planning, or marketing except where a delegation decision directly changes them. The lens is whether hands-off delegation is live and economical.

## 6. Deliverables

Use one overall verdict: **Fully functional**, **Partially functional**, **Not functional**, or **Not verifiable**. Give separate technical-support and economic results. A source-only audit may establish a defect or an impossibility, but must not claim runtime success.

Write results to `prompt_results/agent-readiness-v6/hands-off-delegator-farmer/`, never to an earlier audit folder. Include a `README.md` index, one document per section-3 stage, `findings-and-fixes.md`, and `verification.md`. Each stage needs an evidence matrix and the complete trace above. Rank findings as Critical (core-loop blocker, state corruption, harness crash, or money mint), High (advertised capability dead, materially misleading, economically exploitable, or major compliance gap), Medium (partial mechanic, hidden state, or material agent friction), or Low (localized schema/document/helper drift). Every finding needs an exact file/symbol fix and a proposed positive and negative regression scenario. Do not modify source, tests, catalogs, configuration, or `lat.md/` during the audit.

## Current implementation notes (post-remediation)

New/relevant symbols: `src/farmbench/engine/delegation.ts#FOREMAN_CRITICAL_OVERRIDE_MIN_SCORE`, `src/farmbench/engine/workforce.ts#MAX_SPEND_AUTHORITY_CENTS`.
Changed files: `src/farmbench/engine/delegation.ts`, `src/farmbench/engine/workforce.ts`, `src/farmbench/engine/labor-system.ts`, `src/farmbench/engine/facade.ts`.
Resolved since audit: No finding is resolved - D-01, D-02 and D-03 were all re-verified; `get_delegation_status` remains singly registered and `resolveNightEmergency` still has no Night caller.
Evidence: resolved items were checked against current `src/farmbench`; the dated audit's line numbers are leads only.
Re-audit guard: do not re-report the resolved items as open, and confirm the still-open item at its current symbol owner.
Still open: (High) D-01 - delegated-task review outcomes never feed `verificationRankabilityConsequence`, so blind trust stays rankable.