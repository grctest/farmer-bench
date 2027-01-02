# Prompt: The foreman (FarmBench individual-entity audit)

You are auditing FarmBench for agentic readiness under **one narrow entity: the `foreman` worker and role string `foreman`**. This is not a generic labour audit, a whole-farm strategy, an owner-succession narrative, or a hiring-funnel simulation. The question is whether this **one worker/stakeholder** is simulated end to end: how the agent reaches the role through `hire_worker` or `promote_worker`, the `FOREMAN_SPAN_OF_CONTROL = 5`, the `FOREMAN_TASK_ALLOWLIST` (water_round, water_rounds, records_filing, parts_run, forage_cut_check, feeding_assist, fence_patrol, ditch_mowing, lane_culvert_check), the `FOREMAN_BLOCKED_OPERATIONS` spray and harvest, the `set_autonomy_policy` grant of `reviewThreshold` 0..1 and `autoVerify` versus `FOREMAN_NOT_AUTHORISED`, the rule that owner supervision is never assignable, and the fail-closed review path when critical work is not reviewed unless `autoVerify` and `taskReviewScore` clear the floor. Everything about the foreman that a benchmark farmer would need to reason about is in scope; everything that is not the foreman is out of scope except where a foreman action directly depends on it.

## 1. Read the design docs first, and only these

Read all non-test Markdown files directly under `lat.md/` (exclude `lat.md/tests/**` and `lat.md/.cache/**`), plus root `README.md` and `CHANGELOG.md`. Treat `lat.md/tool-catalog.md`, `lat.md/tool-plumbing.md` and `lat.md/tools.md` as the current implementation map; do not read `plans/` or `deferred/` to establish current status.

Focus especially on:

- `lat.md/machinery-labor.md` — worker roles, hire/promote, wage bands, morale, fatigue, availability and span of control.
- `lat.md/core-primitives.md`, `lat.md/state-model.md`, `lat.md/invariants.md` — `WorkerState`, role strings, direct reports and delegation state persistence.
- `lat.md/scheduler.md`, `lat.md/simulation.md` — work-order binding, `FOREMAN_TASK_ALLOWLIST`, blocked operations and the day/night phase clock.
- `lat.md/finance.md`, `lat.md/finance-night.md`, `lat.md/scoring.md` — foreman wages, payroll, settlement and NAV.
- `lat.md/compliance-trade.md`, `lat.md/community-welfare.md` — review compliance, safety gates and the owner/foreman authority boundary.
- `lat.md/tool-catalog.md`, `lat.md/tool-domains.md`, `lat.md/tool-plumbing.md`, `lat.md/tools.md` — the exposed delegation, labour, payroll and performance tools with schemas and fallbacks.
- `lat.md/catalog-domains.md`, `lat.md/glossary.md` — the `foreman` role string, specialties and the distinction between foreman, owner and hired hand.

From these documents first, understand how the world, the four-phase/365-day phase clock, work orders and the public tool surface are supposed to work, and what a complete foreman-day is supposed to be able to do.

## 2. Adopt the persona

Adopt the perspective of an AI agent playing a full 365-day season that hires or promotes a foreman to extend supervisory capacity beyond what the owner can cover. The agent must decide how to fill the foreman's `FOREMAN_SPAN_OF_CONTROL = 5`, which of the allowed tasks to assign, how to stay within `FOREMAN_BLOCKED_OPERATIONS`, and how to grant review authority through `set_autonomy_policy` with a `reviewThreshold` and `autoVerify`. It must treat `FOREMAN_NOT_AUTHORISED` as a real gate when no policy is set, and must understand that an unreviewed critical work order fails closed unless `autoVerify` and `taskReviewScore` clear the floor. The foreman is working capacity that arrives on time and disappears at day end; there is no off-duty simulation.

Work source-first. Form current findings before consulting any `agent-readiness*/`, `code-quality*/`, sales or environmental audit. Prior reports may preserve finding IDs and suggest probes, but they cannot establish current status. Use `lat locate` or direct reads if semantic search is unavailable. Do not run `bun test`, the full check chain, or a live model provider. Record the seed, ruleset, opening scenario and horizon for any evidence used. A minimal fixed-seed public-dispatcher probe is optional only with explicit operator authorization; otherwise mark runtime behavior as not re-probed. Committed artifacts are dated evidence, not proof that today's source still behaves identically.

Label every material claim **source-verified**, **committed-artifact**, **runtime-probed**, or **historical**. Source-derived arithmetic can prove an impossibility such as a harvest window falling outside the horizon, but it cannot prove that a dispatcher path succeeds.

## 3. Trace the entire end-to-end operational loop for the foreman

Classify a stage as **fully functional** only when all applicable gates pass:

- **Exposed** — exactly one registry entry; correct phase/domain; provider-visible; exported schema admits every handler action, argument, alias and required alternative; no placeholder or shadow registration.
- **Reachable** — `availableToolsForState`, active-domain/opening-state prerequisites, phase locks, capacity, inventory, cash, certifications and enabling tools let a correct agent arrive without hidden state or caller-forged values.
- **Executed** — dispatcher validation, normalization and idempotency route to the real handler; synchronous actions mutate state; work orders bind qualified resources or queue with an actionable activation path; scheduler/Night systems actually run.
- **Effective** — the intended production, quality, risk, compliance or economic variable changes; dependent reads and settlement consume persisted truth rather than caller labels; every sale outlet enforces the same gates.
- **Observable and recoverable** — observations, status tools, alerts, deadlines and opportunities disclose state, prerequisites and the next enabling tool; rejection codes are specific and non-destructive; retry and recovery paths work.
- **Settled and durable** — cash, receivables, inventory and NAV post once; invariants and snapshots survive the next tick, phase and year boundary; scoring includes the relevant assets and liabilities.
- **Repeatable and economical** — a second cycle or equivalent season path works, guard paths fail safely, and a fixed-seed 365-day run can reach terminal state without harness faults. Report technical support and economic viability separately; neither generic reference profitability nor one seed establishes entity profitability.

For each stage record the public tool/action and exact schema, registration and availability predicate, handler, engine mutation, scheduler/Night caller, persisted state and invariants, observation/alert, ledger/NAV settlement, exact source symbol, and evidence class. A helper, constant, state field or notice without a live caller is not an implemented loop.

Walk every one of these foreman-specific stages and decide whether the described reality is actually present, reachable and consequential:

1. **Identity, role string and how the agent reaches the role.** Verify the role string is exactly `foreman` and that both `hireWorker` (direct hire) and `promote_worker` (promotion from a hired hand) can produce it through real handlers that mutate `WorkerState`. Check `ORG_OWNER_ID` remains the root of `orgChart`, that the foreman is a distinct non-owner node, and that `FOREMAN_SPAN_OF_CONTROL = 5` is the bound recorded when the foreman takes direct reports. Verify a foreman cannot be promoted to owner or fired into a non-existent state, and that `workerAvailable` recognizes it as live working capacity.

2. **Best and worst assignment and working conditions.** The best assignments are allowed oversight tasks within `FOREMAN_TASK_ALLOWLIST` (water_round/water_rounds, records_filing, parts_run, forage_cut_check, feeding_assist, fence_patrol, ditch_mowing, lane_culvert_check) plus review of delegated work; the worst are spray and harvest, which are `FOREMAN_BLOCKED_OPERATIONS`. Verify the allowlist and blocklist are enforced in the scheduler and `delegateWorkOrder` (not just notices), that a blocked assignment is rejected with a specific code and a retry path, and that hours/fatigue still apply through `updateWorkerDay`.

3. **Skills, certifications and training.** A foreman needs enough skill for allowed tasks and, critically, review competence for `taskReviewScore`. Verify `WORKER_SPECIALTIES` and `workerSkillFactor` apply, that `hireWorker`/`trainWorker` set the starting skill, and that `attemptCertification`/`CERT_EXAM_IDS` do not spuriously grant sprayer/wps certs that would bypass `FOREMAN_BLOCKED_OPERATIONS`. Check that skill gates for the allowed tasks are real and visible to the agent before assignment.

4. **Scheduling, capacity and fatigue.** Verify `capacityResourcesForState` includes the foreman, that `workerSkillFactor` scales assigned work and that `updateWorkerDay` accrues fatigue while the Night worker loop in `createLaborSystem` applies the recovery (`nightFatigueAfterRecovery`), not `runNightDomainPasses` (which only runs the domain pass list). Check that a foreman at high fatigue cannot silently take more direct reports, that the span-of-control cap is enforced in `orgChart`, and that work orders bind to the foreman only where the task kind is allowed by `TASK_KIND_SPECS`.

5. **Task assignment and review/delegation authority.** Verify `delegateWorkOrder` routes work to the foreman and that `verifyTask` lets the foreman review delegated work, that `set_autonomy_policy` sets `reviewThreshold` in 0..1 and `autoVerify`, and that **owner supervision is never assignable** to the foreman. Check that without a policy `verifyTask` returns `FOREMAN_NOT_AUTHORISED`, that critical work fails closed when unreviewed, and that `autoVerify` only passes when `taskReviewScore` clears the configured floor.

6. **Payroll, morale and retention.** Verify `settleWorkerPay` pays the foreman at the hired wage band once, that `payrollPenaltyCents` and `workersCompPremiumCents` are applied, and that `moraleBand`/`resignationRisk` from `crew-morale.ts` are live for the foreman. Check that low morale or high resignation risk produces a real quit/no-show risk rather than a notice, and that `postLedgerEntry` posts wages once without duplicating across the night pass.

7. **Safety, PPE and health.** Verify `rollInjury` can injure the foreman and that `workerAvailable` gates the foreman out when injured. Check that PPE/cert requirements for any allowed machine-adjacent task are enforced, that fatigue interacts with injury risk, and that an injured foreman's delegated work stays queued for owner or another qualified worker rather than silently completing.

8. **Performance, coaching and autonomy.** Verify `workerPerformanceTier`, `coachWorker` and `warnWorker` in `worker-performance.ts` actually change persisted performance for the foreman and that those changes feed `taskReviewScore` and review authority. Check `setAutonomyPolicy` is the sole grant of review power, that `autoVerify` cannot be set by a caller without the tool, and that a failing review is recoverable (re-assign, re-verify) rather than destructive.

9. **Foreman duties and interactions with crops, herds, machines and stakeholders.** Verify that the allowed tasks reach real engines: water rounds reach `land-water` state, feeding_assist/forage_cut_check reach livestock systems, parts_run and ditch_mowing reach machinery/facility state, records_filing reaches records. Check that `buildObservation` reports span usage, review backlog, blocked operations and the next enabling tool, so an agent can see why spray/harvest cannot be delegated to this worker.

10. **Failure modes: no-show, injury, quit, failed review, gate rejection.** Verify `noShowProbFor` and `TASK_KIND_SPECS` drive no-show, that injury via `rollInjury` and resignation via `resignationRisk` remove the foreman from `workerAvailable`, and that queued work is recoverable. Check that a failed review fails closed unless `autoVerify` and `taskReviewScore` clear the floor, that a full span or blocked operation rejects specifically, and that none of these paths mint cash or crash the harness.

11. **Observation, status and the next enabling tool.** Verify `buildObservation`/`runTick` disclose foreman role, span usage, allowlist/blocklist, autonomy policy, review backlog, morale, fatigue and availability, and that the owning tool surfaces the next enabling action (grant policy, reassign blocked work, hire a replacement). Check that alerts are specific about which gate closed and that no hidden state is required to recover.

12. **Economics, profit, invariants and repeatability.** Reconcile a fixed-seed 365-day season through foreman wages, payroll penalties, workers comp and morale-driven retention, and show that delegated-review throughput vs. owner-only review has an honest economic effect. Repeat a second season to prove span, policy and performance state are durable, and prove guard paths fail safely (FOREMAN_NOT_AUTHORISED, blocked spray/harvest, failed review, full span, quit). Report technical support and economic viability separately; do not infer foreman profitability from the scripted reference or one seed.

## 4. Verify reality against intent in the codebase

Re-derive reality from current code. Start at `TOOL_REGISTRY`, follow `providerVisibleTools`/`exportToolSchemas`, `availableToolsForState`, `validateToolArgs`/`normalizeToolArgKeys`, and `invokeTool`, then trace handler → engine mutation → scheduler/Night → observation → ledger/scoring → invariants. Search for callers of every named helper. Check success and rejection/rollback paths, duplicate registrations, schema parity, caller-controlled economics, units and integer quantities, ID uniqueness, phase/horizon boundaries, and persistence across a tick.

Specifically verify:

- `src/farmbench/engine/delegation.ts#FOREMAN_SPAN_OF_CONTROL`, `src/farmbench/engine/delegation.ts#orgChart`, `src/farmbench/engine/delegation.ts#verifyTask`, `src/farmbench/engine/delegation.ts#delegateWorkOrder`, `src/farmbench/engine/delegation.ts#ORG_OWNER_ID` — that span is enforced, owner supervision is unassignable, and review authority is real.
- `src/farmbench/engine/labor.ts#WorkerState`, `src/farmbench/engine/labor.ts#workerAvailable`, `src/farmbench/engine/labor.ts#updateWorkerDay`, `src/farmbench/engine/labor.ts#settleWorkerPay`, `src/farmbench/engine/labor-system.ts#createLaborSystem`, `src/farmbench/engine/labor-system.ts#runNightDomainPasses`, `src/farmbench/engine/labor-system.ts#rollInjury`, `src/farmbench/engine/labor-system.ts#nightFatigueAfterRecovery` — that the foreman is live, ages, recovers fatigue in the Night worker loop, is paid once, and can be injured.
- `src/farmbench/engine/worker-performance.ts#workerPerformanceTier`, `src/farmbench/engine/worker-performance.ts#coachWorker`, `src/farmbench/engine/worker-performance.ts#warnWorker`, `src/farmbench/engine/worker-performance.ts#setAutonomyPolicy` — that performance and autonomy are persisted and gate review.
- `src/farmbench/engine/crew-morale.ts#moraleBand`, `src/farmbench/engine/crew-morale.ts#resignationRisk`, `src/farmbench/engine/labour-management.ts#hireWorker`, `src/farmbench/engine/labour-management.ts#trainWorker`, `src/farmbench/engine/labour-management.ts#payrollPenaltyCents`, `src/farmbench/engine/labour-management.ts#workersCompPremiumCents` — that hire/promote/pay/retention reach state and cash.
- `src/farmbench/engine/task-assignments.ts#TASK_KIND_SPECS`, `src/farmbench/engine/task-assignments.ts#noShowProbFor`, `src/farmbench/engine/scheduler/index.ts#operatorQualifiedForOperation`, `src/farmbench/engine/scheduler/capacity.ts#capacityResourcesForState`, `src/farmbench/engine/workforce.ts#workerSkillFactor` — that allowlist/blocklist and capacity are enforced at binding time.
- `src/farmbench/tools/registry/labor.ts#laborToolEntries`, `src/farmbench/tools/registry/labor-payroll.ts#laborPayrollToolEntries`, `src/farmbench/tools/registry/labor-performance.ts#laborPerformanceToolEntries`, `src/farmbench/tools/registry/delegation.ts#delegationToolEntries` — that hire/promote, payroll, coaching and delegation tools are exposed once with complete schemas.
- `src/farmbench/engine/tick.ts#runTick`, `src/farmbench/engine/observe.ts#buildObservation`, `src/farmbench/engine/ledger.ts#postLedgerEntry`, `src/farmbench/engine/scoring.ts#scoreFarmRun`, `src/farmbench/engine/state/invariants.ts#assertStateInvariants` — that foreman state and wages survive the tick and year boundary.

## 5. Scope guardrails

Keep scope focused on the foreman and the systems that make foreman supervision work. Audit other workers, crops, herds, machines, buyers and contractors only where a foreman action directly depends on them (an allowed task binding, a blocked spray/harvest, a delegated review). **Workers are treated strictly as working capacity: they turn up for work on time and disappear at the end of the day. There is no home life, housing, family, off-duty time or off-farm simulation, and no succession narrative beyond the role itself.** If a mechanic is documented but advisory-only or unwired, finding and documenting that gap is the point of the audit, not a failure of the prompt.

## 6. Deliverables

Use one overall verdict: **Fully functional**, **Partially functional**, **Not functional**, or **Not verifiable**. Give separate technical-support and economic results. A source-only audit may establish a defect or an impossibility, but must not claim runtime success.

Write results to `prompt_results/entity-readiness/workers/foreman/` under `prompt_results/`, never to an earlier audit folder. Include a `README.md` index, one document per section-3 stage, `findings-and-fixes.md`, and `verification.md`. Each stage needs an evidence matrix and the complete trace above. Rank findings as Critical (core-loop blocker, state corruption, harness crash or money mint), High (advertised capability dead, materially misleading, economically exploitable or major compliance gap), Medium (partial mechanic, hidden state or material agent friction), or Low (localized schema/document/helper drift). Every finding needs an exact file/symbol fix and a proposed positive and negative regression scenario. Do not modify source, tests, catalogs, configuration or `lat.md/` during the audit.

## Current implementation notes (post-remediation)

New/renamed symbols: `src/farmbench/engine/delegation.ts#FOREMAN_CRITICAL_OVERRIDE_MIN_SCORE`, `src/farmbench/engine/workforce.ts#MAX_SPEND_AUTHORITY_CENTS`, `src/farmbench/engine/work-windows.ts#workWindowGateForOrder`, `src/farmbench/engine/credit.ts#lenderStandingTermFactor`.
Changed files: `src/farmbench/engine/workforce.ts`, `src/farmbench/engine/delegation.ts`, `src/farmbench/engine/reputation.ts`, `src/farmbench/engine/labor-system.ts`, `src/farmbench/engine/work-windows.ts`, `src/farmbench/engine/scheduler/capacity.ts`, `src/farmbench/engine/community.ts`.
Resolved in current source (do not re-report as open):
- Audit now-fixed items hold for per-role wage bands, overtime and Night recovery.
- Night auto-verify checks foreman availability/employment, and non-owner haul review is scoped to the operator's manager (prior NEW-01/NEW-02 re-verified).
- `MAX_SPEND_AUTHORITY_CENTS` bounds delegated spend at `workforce.ts:891`.
Remaining caveat: FOR-01..FOR-05 (override floor unreachable at the hand's default 0.85 performance, allowlist/blocklist split, private `rollInjury`, stale Night-helper citation, misleading rejection code) were still OPEN in the matching audit.
