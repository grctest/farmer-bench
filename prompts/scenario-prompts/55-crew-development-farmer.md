# Prompt: The crew-development farmer

You are auditing FarmBench for agentic readiness under **one narrow strategy: a people builder** whose edge is a skilled, reliable crew — assigning production specialties, certifying and training workers, capping delegated spend, and running standing duty rosters so the right hands do the right work. The purpose is to find out whether this narrower workforce tech tree works end-to-end through the public tool surface over a full 365-day season — not whether the whole farming life works.

## 1. Read the design docs first, and only these

Read all non-test Markdown files directly under `lat.md/` (exclude `lat.md/tests/**` and `lat.md/.cache/**`), plus root `README.md` and `CHANGELOG.md`. Treat `lat.md/agent-readiness.md`, `lat.md/remediation-state.md`, `lat.md/code-quality-improvements.md`, `lat.md/tool-catalog.md`, `lat.md/tool-plumbing.md`, `lat.md/tools.md`, and `lat.md/navigation.md` as the current implementation map; do not read `plans/` or `deferred/`.

Work source-first. Form current findings before consulting any `agent-readiness*/`, `code-quality*/`, or sales/environmental audit. Prior reports may preserve finding IDs and suggest probes, but they cannot establish current status. Use `lat locate` or direct reads if semantic search is unavailable. Do not run `bun test`, the full check chain, or a live model provider. Record the seed, ruleset, opening scenario, and horizon for any evidence used. A minimal fixed-seed public-dispatcher probe is optional only with explicit operator authorization; otherwise mark runtime behavior as not re-probed. Committed artifacts are dated evidence, not proof that today's source still behaves identically.

Label every material claim **source-verified**, **committed-artifact**, **runtime-probed**, or **historical**. Source-derived arithmetic can prove an impossibility such as a bearing period exceeding the horizon, but it cannot prove that a dispatcher path succeeds.

Focus especially on:

- `lat.md/machinery-labor.md` — Labor; Hiring, morale, and comp; Worker performance and coaching; Worker skill, authority, and standing rosters.
- `lat.md/community-welfare.md` — Owner work capacity.
- `lat.md/environmental-systems.md` — Worker safety.
- `lat.md/scheduler.md` — Capacity; Scheduling loop; Supervisor hierarchy; Crew capacity caveat.
- `lat.md/finance.md` — Ledger; Night settlement.
- `lat.md/compliance-trade.md` — Employment compliance and PPE.
- `lat.md/tool-catalog.md`, `lat.md/tool-plumbing.md`, `lat.md/tools.md`, `lat.md/tool-domains.md`, `lat.md/navigation.md`, `lat.md/agent-readiness.md`, `lat.md/remediation-state.md`, `lat.md/code-quality-improvements.md` — current implementation map and hardening context, not proof of runtime success.

From these documents first, understand how the world, the four-phase/365-day phase clock, Night labour and delegation passes, and the public tool surface are supposed to work, and what a developed crew is supposed to be able to do.

## 2. Adopt the persona

Adopt the perspective of an AI agent actually playing a full 365-day season through tool calls with the goal of running this high-skill farm and turning a profit. Use a fixed seed (for example `--seed 1`) and the public tool surface; do not invoke a live model provider without explicit operator authorization. The agent assigns specialties with skill floors, pays for exams and training, sets spend limits and duty rosters, and watches rolling quality, reliability, and review-discipline scores. It does not set org charts or foreman hierarchies for their own sake, trade, or expand — crew capability is the whole edge, and unlike the large-crew multi-foreman farmer it tests the worker record (specialty, cert, spend, roster, score) rather than the management chart.

Before collecting evidence, record the fixed seed, ruleset id, opening scenario/state and active domains, and 365-day horizon. Work source-first. Form current findings before consulting any `agent-readiness*/`, `code-quality*/`, or sales/environmental audit. Prior reports may preserve finding IDs and suggest probes, but they cannot establish current status. Do not run `bun test`, the full check chain, or a live model provider. A minimal fixed-seed public-dispatcher probe is optional only with explicit operator authorization; otherwise mark runtime behavior as not re-probed. Committed artifacts are dated evidence, not proof that today's source still behaves identically. Label every material claim **source-verified**, **committed-artifact**, **runtime-probed**, or **historical**. Do not assume seed 1 profitability or generic reference profitability proves this persona; report technical support and economic viability separately.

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

1. **Orientation** — use `get_hire_market` (`*`), `get_worker_performance` (`*`), `manage_workforce action=gaps` (`M/A/E`), and the observation readiness view. Verify worker ids, roles, skills, certifications, spend limits, duties, quality, reliability, and review discipline are visible without hidden-state lookups.
2. **Specialties** — use `manage_workforce action=specialty` (`M/A/E`) with a closed `specialty` id and `workerId`/`worker_id`. Verify skill floors, rejection recovery through `train_worker`, and the specialty's actual effect on qualified assignment, scheduler capacity, and harvest quality.
3. **Certification and training** — compare `train_worker` (`M/A/E`) with `manage_workforce action=certify` (`M/A/E`). Verify paid skill gain, seeded exam outcomes, named safety certificates, certification gates on dangerous work, and ledger/payroll settlement; do not assume both paths grant identical credentials.
4. **Spend authority** — use `manage_workforce action=spend_limit` (`M/A/E`) and `delegate_work_order` (`M/A/E`) to test `APPROVAL_REQUIRED`. Verify `withinSpendAuthority` at delegation and scheduler activation, the units compared against the limit, and the real recovery path; no public approval tool should be invented.
5. **Rosters** — use `manage_workforce` (`M/A/E`) with `roster`, `run_round`, and `gaps`. Trace `setStandingDuty` and `advanceStandingDuties` into materialized duties and seeded attendance inside `advanceDelegationNight`/`createLaborSystem`, including owner-only farms, overdue alerts, and retry without duplicate completion.
6. **Scores** — use `get_worker_performance`, `coach_worker`, `warn_worker`, `set_autonomy_policy` (`M/A/E` for mutations), and `verify_task` (`M/A/E`). Keep rolling work quality, attendance reliability, and review discipline separate; trace `advanceWorkerPerformanceNight`, `rollWorkerReliabilityNight`, `advanceDelegationNight`, failed-review withholding, and conduct reporting.
7. **Profit** — reconcile hiring, training, certification, wages, review withholding, incidents, and work quality against output and terminal NAV. Repeat assignment-review-payroll cycles and cross a year boundary; separate technical support from economic viability without relying on seed 1 or the generic reference year.

## 4. Verify reality against intent in the codebase

Re-derive reality from current code. Start at `TOOL_REGISTRY`, follow `providerVisibleTools`/`exportToolSchemas`, `availableToolsForState`, `validateToolArgs`/`normalizeToolArgKeys`, and `invokeTool`, then trace handler → engine mutation → scheduler/Night → observation → ledger/scoring → invariants. Search for callers of every named helper. Check success and rejection/rollback paths, duplicate registrations, schema parity, caller-controlled economics, units and integer quantities, ID uniqueness, phase/horizon boundaries, and persistence across a tick. Use the current owner of a split or moved symbol rather than assuming an older aggregate file still contains it.

Specifically verify:

- `src/farmbench/tools/registry/workforce.ts#workforceToolEntries`, `src/farmbench/tools/registry/labor.ts#laborToolEntries`, `src/farmbench/tools/registry/labor-training.ts#laborTrainingToolEntries`, `src/farmbench/tools/registry/labor-performance.ts#laborPerformanceToolEntries`, and `src/farmbench/tools/registry/delegation.ts#delegationToolEntries`; check exact actions, aliases, fallback keys, employed-worker prerequisites, and duplicate/shadow registrations.
- `src/farmbench/engine/workforce.ts#WORKER_SPECIALTIES`, `src/farmbench/engine/workforce.ts#setWorkerSpecialty`, `src/farmbench/engine/workforce.ts#attemptCertification`, `src/farmbench/engine/workforce.ts#setSpendLimit`, `src/farmbench/engine/workforce.ts#withinSpendAuthority`, `src/farmbench/engine/workforce.ts#setStandingDuty`, `src/farmbench/engine/workforce.ts#advanceStandingDuties`, and `src/farmbench/engine/workforce.ts#workerSkillFactor`; verify each helper has a live mutation, scheduler, or settlement caller.
- `src/farmbench/engine/labour-management.ts#trainWorker`, `src/farmbench/engine/labour-management.ts#hireMarketCandidate`, `src/farmbench/engine/labour-management.ts#hireMarketPoolSize`, `src/farmbench/engine/labour-management.ts#hireSurgeMultiplier`, `src/farmbench/engine/labour-ramp.ts#onboardingRampDays`, `src/farmbench/engine/crew-morale.ts#moraleBand`, and `src/farmbench/engine/crew-morale.ts#resignationRisk`; the morale helpers moved to `crew-morale.ts`.
- `src/farmbench/engine/worker-performance.ts#advanceWorkerPerformanceNight`, `src/farmbench/engine/worker-performance.ts#performanceScore`, `src/farmbench/engine/worker-performance.ts#DEFAULT_PERFORMANCE_SCORE`, `src/farmbench/engine/worker-performance.ts#delegationQuality`, `src/farmbench/engine/worker-performance.ts#DEFAULT_DELEGATION_QUALITY`, `src/farmbench/engine/worker-performance.ts#coachWorker`, `src/farmbench/engine/worker-performance.ts#warnWorker`, and `src/farmbench/engine/worker-performance.ts#setAutonomyPolicy`.
- `src/farmbench/engine/task-assignments.ts#reliabilityScoreFor`, `src/farmbench/engine/task-assignments.ts#DEFAULT_RELIABILITY_SCORE`, `src/farmbench/engine/task-assignments.ts#gradeTaskWork`, `src/farmbench/engine/task-assignments.ts#rollWorkerReliabilityNight`, `src/farmbench/engine/delegation.ts#delegateWorkOrder`, and `src/farmbench/engine/delegation.ts#advanceDelegationNight`; verify tasks are scored once and critical unreviewed work fails before payroll.
- `src/farmbench/engine/labor-system.ts#createLaborSystem`, `src/farmbench/engine/scheduler/index.ts#operatorQualifiedForOperation`, `src/farmbench/engine/scheduler/index.ts#runScheduler`, `src/farmbench/engine/scheduler/capacity.ts#capacityResourcesForState`, and `src/farmbench/engine/crop-completion.ts#applyCropWorkOrderCompletion`; trace skill, specialty, certification, fatigue, and spend authority into real capacity and output.
- `src/farmbench/engine/state/invariants-extra.ts#assertStandingDutiesState`, `src/farmbench/engine/observe.ts#buildObservation`, `src/farmbench/runner/conduct.ts#deriveConductProfile`, `src/farmbench/engine/ledger.ts#postLedgerEntry`, `src/farmbench/engine/scoring.ts#computeNav`, and `src/farmbench/engine/state/invariants.ts#assertStateInvariants`.
- Check caller-trusted skill/certification/reliability/review inputs, seeded candidate consistency, cents versus hours/acres in spend authority, duplicate worker/task/duty/notice IDs, terminal-task re-review, Night ordering, owner-only execution, rollback after rejection, and actionable recovery for unqualified or over-limit work.

## 5. Scope guardrails

Keep scope focused on agentic farming operations and system functionality — the farmer's home life and post-death succession planning are out of scope. Do not audit foreman hierarchies and delegation politics beyond spend/review mechanics, agronomy depth, or marketing except where a crew decision directly changes them. The lens is whether workforce development is live and economical.

## 6. Deliverables

Use one overall verdict: **Fully functional**, **Partially functional**, **Not functional**, or **Not verifiable**. Give separate technical-support and economic results. A source-only audit may establish a defect or an impossibility, but must not claim runtime success.

Write results to `prompt_results/agent-readiness-v6/crew-development-farmer/`, never to an earlier audit folder. Include a `README.md` index, one document per section-3 stage, `findings-and-fixes.md`, and `verification.md`. Each stage needs an evidence matrix and the complete trace above. Rank findings as Critical (core-loop blocker, state corruption, harness crash, or money mint), High (advertised capability dead, materially misleading, economically exploitable, or major compliance gap), Medium (partial mechanic, hidden state, or material agent friction), or Low (localized schema/document/helper drift). Every finding needs an exact file/symbol fix and a proposed positive and negative regression scenario. Do not modify source, tests, catalogs, configuration, or `lat.md/` during the audit.

## Current implementation notes (post-remediation)

New/relevant symbols: `src/farmbench/engine/workforce.ts#MAX_SPEND_AUTHORITY_CENTS`, `src/farmbench/engine/delegation.ts#FOREMAN_CRITICAL_OVERRIDE_MIN_SCORE`.
Changed files: `src/farmbench/engine/workforce.ts`, `src/farmbench/engine/delegation.ts`, `src/farmbench/engine/scheduler/capacity.ts`, `src/farmbench/engine/scheduler/index.ts`.
Resolved since audit: CW-03 - `nextDutyCompletionId` plus a lastDoneDay/interval guard prevents same-day duplicate completions and notices use `uniqueNoticeId`.
Still open (Medium): CW-01 - verify `setSpendLimit` now actually enforces the published `MAX_SPEND_AUTHORITY_CENTS`; CW-02 specialty can reach scheduler qualification without a named safety certificate.
