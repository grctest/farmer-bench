# Prompt: The livestock worker (FarmBench individual-entity audit)

You are auditing FarmBench for agentic readiness under **one narrow entity: the `livestock` "Livestock worker" and role string `livestock`**. This is not a herd-health strategy, a dairy or sheep enterprise plan, a generic labour audit, or a whole-farm season. The question is whether this **one worker/stakeholder** is simulated end to end: the `livestock` wage band of 1600–2800¢/hr, the `milker` (minSkill 0.5) and `stockperson` (minSkill 0.5) specialties, the standing duties feed, water, bedding, clean, vaccinate, deworm, foot_trim, shear, inspect, dispose and vet, the duty statuses present/late/no_show, the welfare issue created when bedding is older than 7 days, and the `night_work` exposure carried by muster-day tasks `night_check` and `lambing_watch`. Everything about the livestock worker that a benchmark farmer would need to reason about is in scope; everything that is not the livestock worker is out of scope except where a livestock action directly depends on it.

## 1. Read the design docs first, and only these

Read all non-test Markdown files directly under `lat.md/` (exclude `lat.md/tests/**` and `lat.md/.cache/**`), plus root `README.md` and `CHANGELOG.md`. Treat `lat.md/agent-readiness.md`, `lat.md/remediation-state.md`, `lat.md/code-quality-improvements.md`, `lat.md/tool-catalog.md`, `lat.md/tool-plumbing.md`, `lat.md/tools.md`, and `lat.md/navigation.md` as the current implementation map; do not read `plans/` or `deferred/` to establish current status.

Focus especially on:

- `lat.md/machinery-labor.md` — livestock worker hire, wage band, standing duties, duty status, fatigue and morale.
- `lat.md/livestock.md`, `lat.md/livestock-systems.md`, `lat.md/nutrient-herd-detail.md` — chore routines, bedding, health programmes, muster days and herd welfare state.
- `lat.md/core-primitives.md`, `lat.md/state-model.md`, `lat.md/invariants.md` — `WorkerState`, standing-duty state, duty status and persistence.
- `lat.md/scheduler.md`, `lat.md/simulation.md` — duty binding, `night_work` exposure and the day/night phase clock.
- `lat.md/finance.md`, `lat.md/finance-night.md`, `lat.md/scoring.md` — wages, overtime/night premiums, payroll and NAV.
- `lat.md/compliance-trade.md`, `lat.md/community-welfare.md` — animal welfare, biosecurity and standing-duty compliance.
- `lat.md/tool-catalog.md`, `lat.md/tool-domains.md`, `lat.md/tool-plumbing.md`, `lat.md/tools.md` — the exposed hire, workforce, payroll and standing-duty tools with schemas and fallbacks.

From these documents first, understand how the world, the four-phase/365-day phase clock, work orders and the public tool surface are supposed to work, and what a complete livestock-worker-day is supposed to be able to do.

## 2. Adopt the persona

Adopt the perspective of an AI agent playing a full 365-day season that hires livestock workers to run daily chores and muster-day tasks. The agent must set standing duties (`setStandingDuty`) for feed, water, bedding, clean, vaccinate, deworm, foot_trim, shear, inspect, dispose and vet, track duty status as present/late/no_show, and keep bedding fresh because bedding older than 7 days creates a real welfare issue. It must account for `night_work` exposure on `night_check` and `lambing_watch`, assign the `milker` and `stockperson` specialties only at skill ≥0.5, and understand that animal-health outcomes depend on chores actually completed rather than notices. The livestock worker is working capacity that arrives on time and disappears at day end; there is no off-duty simulation.

Work source-first. Form current findings before consulting any `agent-readiness*/`, `code-quality*/`, sales or environmental audit. Prior reports may preserve finding IDs and suggest probes, but they cannot establish current status. Use `lat locate` or direct reads if semantic search is unavailable. Do not run `bun test`, the full check chain, or a live model provider. Record the seed, ruleset, opening scenario and horizon for any evidence used. A minimal fixed-seed public-dispatcher probe is optional only with explicit operator authorization; otherwise mark runtime behavior as not re-probed. Committed artifacts are dated evidence, not proof that today's source still behaves identically.

Label every material claim **source-verified**, **committed-artifact**, **runtime-probed**, or **historical**. Source-derived arithmetic can prove an impossibility such as a harvest window falling outside the horizon, but it cannot prove that a dispatcher path succeeds.

## 3. Trace the entire end-to-end operational loop for the livestock worker

Classify a stage as **fully functional** only when all applicable gates pass:

- **Exposed** — exactly one registry entry; correct phase/domain; provider-visible; exported schema admits every handler action, argument, alias and required alternative; no placeholder or shadow registration.
- **Reachable** — `availableToolsForState`, active-domain/opening-state prerequisites, phase locks, capacity, inventory, cash, certifications and enabling tools let a correct agent arrive without hidden state or caller-forged values.
- **Executed** — dispatcher validation, normalization and idempotency route to the real handler; synchronous actions mutate state; work orders bind qualified resources or queue with an actionable activation path; scheduler/Night systems actually run.
- **Effective** — the intended production, quality, risk, compliance or economic variable changes; dependent reads and settlement consume persisted truth rather than caller labels; every sale outlet enforces the same gates.
- **Observable and recoverable** — observations, status tools, alerts, deadlines and opportunities disclose state, prerequisites and the next enabling tool; rejection codes are specific and non-destructive; retry and recovery paths work.
- **Settled and durable** — cash, receivables, inventory and NAV post once; invariants and snapshots survive the next tick, phase and year boundary; scoring includes the relevant assets and liabilities.
- **Repeatable and economical** — a second cycle or equivalent season path works, guard paths fail safely, and a fixed-seed 365-day run can reach terminal state without harness faults. Report technical support and economic viability separately; neither generic reference profitability nor one seed establishes entity profitability.

For each stage record the public tool/action and exact schema, registration and availability predicate, handler, engine mutation, scheduler/Night caller, persisted state and invariants, observation/alert, ledger/NAV settlement, exact source symbol, and evidence class. A helper, constant, state field or notice without a live caller is not an implemented loop.

Walk every one of these livestock-worker-specific stages and decide whether the described reality is actually present, reachable and consequential:

1. **Identity, role string and how the agent hires it.** Verify the role string is exactly `livestock`, that `hireWorker`/`hireMarketCandidate` create a `WorkerState` with the `livestock` wage band of 1600–2800¢/hr, and that `workerAvailable` sees the new worker. Check the band is distinct from field/machinery/logistics and that wage validation prevents a caller rate outside it. Verify `milker` and `stockperson` are production specialties attached to this role, not separate role strings.

2. **Best and worst assignment and working conditions.** Best assignments are standing duties matched to a worker's specialty, done on time with fresh bedding; worst are sub-skill health tasks, stale bedding older than 7 days, and repeated `night_work`. Verify `WORKER_SPECIALTIES.milker`/`stockperson` minSkill 0.5 is enforced by `SPECIALTY_FOR_OPERATION`, that duty status present/late/no_show is real and consequential, and that stale bedding produces a measurable welfare issue through `runNightDomainPasses` rather than only a notice.

3. **Skills, certifications and training.** Verify `workerSkillFactor` scales livestock work, `trainWorker` raises skill, and `attemptCertification`/`CERT_EXAM_IDS` grant any certs required for vaccinate/deworm/vet duties. Check that `milker` minSkill 0.5 and `stockperson` minSkill 0.5 gate assignment through `setStandingDuty`/scheduler, and that training cost and skill gain persist.

4. **Scheduling, capacity and standing duties.** Verify `setStandingDuty` writes persisted daily duties from the allowed set (feed, water, bedding, clean, vaccinate, deworm, foot_trim, shear, inspect, dispose, vet) and that `capacityResourcesForState` budgets hours for them. Check `updateWorkerDay` accrues fatigue and that muster-day tasks `night_check`/`lambing_watch` add `night_work` exposure visible at scheduling time, with a recovery path the next day.

5. **Task assignment and review/delegation authority.** Verify standing duties bind through `TASK_KIND_SPECS` and `delegateWorkOrder`, and that `verifyTask` routes health-sensitive duties under owner or foreman review where allowed. Check `FOREMAN_TASK_ALLOWLIST` interaction (`feeding_assist` delegable, vaccinate/vet likely not) and that a rejected duty rolls back without consuming hours or minting a completed chore.

6. **Payroll, morale and retention.** Verify `settleWorkerPay` pays the `livestock` band once, with any night duty premium, and that `payrollPenaltyCents` and `workersCompPremiumCents` apply. Check `moraleBand`/`resignationRisk` are live and that a no_show/shortfall on critical chores has an economic and welfare consequence, with `postLedgerEntry` posting wages once.

7. **Safety, PPE and health.** Verify `rollInjury` can injure the worker and `workerAvailable` gates out injured workers, that biosecurity and PPE gates for vaccinate/dispose/vet are real, and that injury on a muster day leaves duties recoverable. Check that `night_work` exposure interacts with fatigue and that animal welfare gates respond to duty completion.

8. **Performance, coaching and autonomy.** Verify `workerPerformanceTier`, `coachWorker` and `warnWorker` persist performance and that performance feeds `workerSkillFactor` or `taskReviewScore`. Check `setAutonomyPolicy` governs review of delegated chores, that late/no_show statuses affect performance, and that a failed duty review is recoverable.

9. **Livestock-worker duties and interactions with herds, crops, machines and stakeholders.** Verify the specific chores reach real herd state: feed/water/bedding/clean change animal health and welfare, vaccinate/deworm/foot_trim/shear interact with the herd-health programme, inspect/dispose/vet drive diagnostics and biosecurity, and `night_check`/`lambing_watch` run at night. Check `buildObservation` reports duty status, standing duties, bedding age, night-work exposure and the next enabling tool, so the agent can see a welfare issue before it becomes a loss.

10. **Failure modes: no-show, injury, quit, failed review, gate rejection.** Verify duty status late/no_show, `noShowProbFor`, `rollInjury` and `resignationRisk` remove or degrade availability and that chores stay queued or reassignable. Check that stale bedding, a failed health-duty review, a sub-skill specialty assignment and a night-work overload each produce a specific non-destructive outcome, and that none mint cash or crash the harness.

11. **Observation, status and the next enabling tool.** Verify `buildObservation`/`runTick` disclose livestock-worker role, specialties, skill, duty status, standing duties, bedding age, fatigue, night-work exposure and blocked chores, and that the tool surfaces the next enabling action (reassign a missed duty, refresh bedding, rest after night work, train). Check alerts name the exact welfare or gate issue and that no hidden state is required to recover.

12. **Economics, profit, invariants and repeatability.** Reconcile a fixed-seed 365-day season through livestock wages at `livestock` band rates, night premiums, payroll penalties and workers comp against herd-health and welfare outcomes actually achieved. Repeat a second season to prove standing duties, bedding age, specialties and performance persist, and prove guard paths fail safely. Report technical support and economic viability separately; do not infer livestock-worker profitability from the scripted reference or one seed.

## 4. Verify reality against intent in the codebase

Re-derive reality from current code. Start at `TOOL_REGISTRY`, follow `providerVisibleTools`/`exportToolSchemas`, `availableToolsForState`, `validateToolArgs`/`normalizeToolArgKeys`, and `invokeTool`, then trace handler → engine mutation → scheduler/Night → observation → ledger/scoring → invariants. Search for callers of every named helper. Check success and rejection/rollback paths, duplicate registrations, schema parity, caller-controlled economics, units and integer quantities, ID uniqueness, phase/horizon boundaries, and persistence across a tick.

Specifically verify:

- `src/farmbench/engine/labor.ts#WorkerState`, `src/farmbench/engine/labor.ts#workerAvailable`, `src/farmbench/engine/labor.ts#updateWorkerDay`, `src/farmbench/engine/labor.ts#settleWorkerPay`, `src/farmbench/engine/labor-system.ts#createLaborSystem`, `src/farmbench/engine/labor-system.ts#runNightDomainPasses`, `src/farmbench/engine/labor-system.ts#rollInjury` — that duty status, fatigue and night settlement are real.
- `src/farmbench/engine/workforce.ts#WORKER_SPECIALTIES`, `src/farmbench/engine/workforce.ts#CERT_EXAM_IDS`, `src/farmbench/engine/workforce.ts#attemptCertification`, `src/farmbench/engine/workforce.ts#setStandingDuty`, `src/farmbench/engine/workforce.ts#workerSkillFactor`, `src/farmbench/engine/labour-management.ts#hireWorker`, `src/farmbench/engine/labour-management.ts#trainWorker` — that specialties at minSkill 0.5 and standing duties are applied.
- `src/farmbench/engine/task-assignments.ts#TASK_KIND_SPECS`, `src/farmbench/engine/task-assignments.ts#noShowProbFor`, `src/farmbench/engine/scheduler/capacity.ts#capacityResourcesForState`, `src/farmbench/engine/delegation.ts#delegateWorkOrder`, `src/farmbench/engine/delegation.ts#verifyTask` — that chores bind, night_work is budgeted and review is real.
- `src/farmbench/engine/crew-morale.ts#moraleBand`, `src/farmbench/engine/crew-morale.ts#resignationRisk`, `src/farmbench/engine/worker-performance.ts#workerPerformanceTier`, `src/farmbench/engine/worker-performance.ts#coachWorker`, `src/farmbench/engine/worker-performance.ts#warnWorker`, `src/farmbench/engine/worker-performance.ts#setAutonomyPolicy`, `src/farmbench/engine/labour-management.ts#payrollPenaltyCents`, `src/farmbench/engine/labour-management.ts#workersCompPremiumCents` — that retention, performance and payroll are live.
- `src/farmbench/tools/registry/labor.ts#laborToolEntries`, `src/farmbench/tools/registry/labor-payroll.ts#laborPayrollToolEntries`, `src/farmbench/tools/registry/labor-performance.ts#laborPerformanceToolEntries`, `src/farmbench/tools/registry/workforce.ts#workforceToolEntries`, `src/farmbench/tools/registry/delegation.ts#delegationToolEntries` — that hire, payroll, performance, workforce (standing duty) and delegation tools are exposed once with complete schemas.
- `src/farmbench/engine/tick.ts#runTick`, `src/farmbench/engine/observe.ts#buildObservation`, `src/farmbench/engine/ledger.ts#postLedgerEntry`, `src/farmbench/engine/scoring.ts#scoreFarmRun`, `src/farmbench/engine/state/invariants.ts#assertStateInvariants` — that livestock state, bedding age and wages survive the tick and year boundary.

## 5. Scope guardrails

Keep scope focused on the livestock worker and the systems that make herd chores work. Audit herds, health programmes, crops, machines and buyers only where a livestock action directly depends on them (a standing duty, a welfare gate, a muster day). The `milker` and `stockperson` specialties are covered by dedicated prompts; here audit them only as attached to the `livestock` role. **Workers are treated strictly as working capacity: they turn up for work on time and disappear at the end of the day. There is no home life, housing, family, off-duty time or off-farm simulation, and `night_work` is a work-exposure attribute, not an off-duty simulation.** If a mechanic is documented but advisory-only or unwired, finding and documenting that gap is the point of the audit, not a failure of the prompt.

## 6. Deliverables

Use one overall verdict: **Fully functional**, **Partially functional**, **Not functional**, or **Not verifiable**. Give separate technical-support and economic results. A source-only audit may establish a defect or an impossibility, but must not claim runtime success.

Write results to `prompt_results/entity-readiness/workers/livestock-worker/` under `prompt_results/`, never to an earlier audit folder. Include a `README.md` index, one document per section-3 stage, `findings-and-fixes.md`, and `verification.md`. Each stage needs an evidence matrix and the complete trace above. Rank findings as Critical (core-loop blocker, state corruption, harness crash or money mint), High (advertised capability dead, materially misleading, economically exploitable or major compliance gap), Medium (partial mechanic, hidden state or material agent friction), or Low (localized schema/document/helper drift). Every finding needs an exact file/symbol fix and a proposed positive and negative regression scenario. Do not modify source, tests, catalogs, configuration or `lat.md/` during the audit.

## Current implementation notes (post-remediation)

New/renamed symbols: `src/farmbench/engine/delegation.ts#FOREMAN_CRITICAL_OVERRIDE_MIN_SCORE`, `src/farmbench/engine/workforce.ts#MAX_SPEND_AUTHORITY_CENTS`, `src/farmbench/engine/reputation.ts#regulatorStandingView`, `src/farmbench/engine/work-windows.ts#workWindowGateForOrder`.
Changed files: `src/farmbench/engine/workforce.ts`, `src/farmbench/engine/delegation.ts`, `src/farmbench/engine/reputation.ts`, `src/farmbench/engine/labor-system.ts`, `src/farmbench/engine/work-windows.ts`, `src/farmbench/engine/scheduler/capacity.ts`, `src/farmbench/engine/community.ts`.
Resolved in current source (do not re-report as open):
- Audit now-fixed items hold: per-role wage bands, the overtime multiplier, `orderHours = 0` at Night, named-lessor standing in NAV, supplier/buyer standing, and certification gates.
- FOR-01 is refined by `FOREMAN_CRITICAL_OVERRIDE_MIN_SCORE`: a high-scoring foreman can override a failed critical review instead of owner-only.
- `MAX_SPEND_AUTHORITY_CENTS` bounds delegated spend and `regulatorStandingView` publishes standing on the observation path.
Remaining caveat: flower-cutting-crew F-01..F-06 and the food-bank findings were still OPEN in the matching audits; re-verify before closing. No runtime probe was performed.
