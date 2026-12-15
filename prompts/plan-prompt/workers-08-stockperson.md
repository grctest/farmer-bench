# Prompt: The stockperson (FarmBench individual-entity audit)

You are auditing FarmBench for agentic readiness under **one narrow entity: the `stockperson` production specialty** (label "Stock handling and health", `minSkill 0.5`). This is not a herd-health strategy, a sheep or cattle enterprise plan, a generic labour audit, or a whole-farm season. The specialty is **not a worker role string**: it is assigned to a hired worker (normally `livestock`) through `manage_workforce` and consumed by `SPECIALTY_FOR_OPERATION`. The question is whether this **one worker capability** is simulated end to end: the `WORKER_SPECIALTIES.stockperson` definition and `minSkill 0.5`, chores, BCS scoring, FEC drench, footbath/shear relief, quarantine, movement checks, deadstock disposal and biosecurity, and the interaction with herd-health programme diagnostics. Everything about the stockperson specialty that a benchmark farmer would need to reason about is in scope; everything that is not the stockperson is out of scope except where a stock-handling action directly depends on it.

## 1. Read the design docs first, and only these

Read all non-test Markdown files directly under `lat.md/` (exclude `lat.md/tests/**` and `lat.md/.cache/**`), plus root `README.md` and `CHANGELOG.md`. Treat `lat.md/tool-catalog.md`, `lat.md/tool-plumbing.md` and `lat.md/tools.md` as the current implementation map (`agent-readiness.md`, `remediation-state.md`, `code-quality-improvements.md` and `navigation.md` are absent from this checkout); do not read `plans/` or `deferred/` to establish current status.

Focus especially on:

- `lat.md/machinery-labor.md` — specialties, `manage_workforce`, skill gating, hired wages, fatigue and morale.
- `lat.md/livestock.md`, `lat.md/livestock-systems.md`, `lat.md/nutrient-herd-detail.md` — chores, BCS, FEC/drench, footbath/shear, quarantine, movement, deadstock and herd-health diagnostics.
- `lat.md/core-primitives.md`, `lat.md/state-model.md`, `lat.md/invariants.md` — `WorkerState`, specialty assignment and herd-health state persistence.
- `lat.md/scheduler.md`, `lat.md/simulation.md` — `SPECIALTY_FOR_OPERATION`, duty binding, `night_work` exposure and the day/night phase clock.
- `lat.md/finance.md`, `lat.md/finance-night.md`, `lat.md/scoring.md` — health-treatment costs, losses, payroll and NAV.
- `lat.md/compliance-trade.md`, `lat.md/community-welfare.md` — biosecurity, movement compliance and animal welfare.
- `lat.md/tool-catalog.md`, `lat.md/tool-domains.md`, `lat.md/tool-plumbing.md`, `lat.md/tools.md` — the exposed workforce, payroll and herd tools with schemas and fallbacks.

From these documents first, understand how the world, the four-phase/365-day phase clock, work orders and the public tool surface are supposed to work, and what a complete stockperson-day is supposed to be able to do.

## 2. Adopt the persona

Adopt the perspective of an AI agent playing a full 365-day season with a herd that needs a worker holding the `stockperson` specialty. The agent must assign the specialty through `manage_workforce` to a worker with skill ≥0.5, rely on `SPECIALTY_FOR_OPERATION` to bind stock-handling operations, and execute chores, BCS scoring, FEC drench, footbath/shear relief, quarantine, movement checks, deadstock disposal and biosecurity so that herd-health diagnostics actually improve. It must know there is no separate stockperson wage band — pay comes from the hired worker's role band. The stockperson worker is working capacity that arrives on time and disappears at day end; there is no off-duty simulation.

Work source-first. Form current findings before consulting any `agent-readiness*/`, `code-quality*/`, sales or environmental audit. Prior reports may preserve finding IDs and suggest probes, but they cannot establish current status. Use `lat locate` or direct reads if semantic search is unavailable. Do not run `bun test`, the full check chain, or a live model provider. Record the seed, ruleset, opening scenario and horizon for any evidence used. A minimal fixed-seed public-dispatcher probe is optional only with explicit operator authorization; otherwise mark runtime behavior as not re-probed. Committed artifacts are dated evidence, not proof that today's source still behaves identically.

Label every material claim **source-verified**, **committed-artifact**, **runtime-probed**, or **historical**. Source-derived arithmetic can prove an impossibility such as a harvest window falling outside the horizon, but it cannot prove that a dispatcher path succeeds.

## 3. Trace the entire end-to-end operational loop for the stockperson

Classify a stage as **fully functional** only when all applicable gates pass:

- **Exposed** — exactly one registry entry; correct phase/domain; provider-visible; exported schema admits every handler action, argument, alias and required alternative; no placeholder or shadow registration.
- **Reachable** — `availableToolsForState`, active-domain/opening-state prerequisites, phase locks, capacity, inventory, cash, certifications and enabling tools let a correct agent arrive without hidden state or caller-forged values.
- **Executed** — dispatcher validation, normalization and idempotency route to the real handler; synchronous actions mutate state; work orders bind qualified resources or queue with an actionable activation path; scheduler/Night systems actually run.
- **Effective** — the intended production, quality, risk, compliance or economic variable changes; dependent reads and settlement consume persisted truth rather than caller labels; every sale outlet enforces the same gates.
- **Observable and recoverable** — observations, status tools, alerts, deadlines and opportunities disclose state, prerequisites and the next enabling tool; rejection codes are specific and non-destructive; retry and recovery paths work.
- **Settled and durable** — cash, receivables, inventory and NAV post once; invariants and snapshots survive the next tick, phase and year boundary; scoring includes the relevant assets and liabilities.
- **Repeatable and economical** — a second cycle or equivalent season path works, guard paths fail safely, and a fixed-seed 365-day run can reach terminal state without harness faults. Report technical support and economic viability separately; neither generic reference profitability nor one seed establishes entity profitability.

For each stage record the public tool/action and exact schema, registration and availability predicate, handler, engine mutation, scheduler/Night caller, persisted state and invariants, observation/alert, ledger/NAV settlement, exact source symbol, and evidence class. A helper, constant, state field or notice without a live caller is not an implemented loop.

Walk every one of these stockperson-specific stages and decide whether the described reality is actually present, reachable and consequential:

1. **Identity, specialty definition and how the agent assigns it.** Verify `WORKER_SPECIALTIES.stockperson` exists with label "Stock handling and health" and `minSkill 0.5`, and that it is a **specialty, not a role string** — the underlying worker remains e.g. `livestock`. Check `manage_workforce` assigns it to a worker meeting the skill floor, that assignment persists on the worker seam (`WorkerSeamState`), and that no hire path creates a `stockperson` role. Verify the stock-handling gates (`SPECIALTY_FOR_CARE_TASK`, `SPECIALTY_TASK_REQUIREMENTS`) map duties to the specialty so assignment has operational effect, and note whether `SPECIALTY_FOR_OPERATION` has any stockperson entry.

2. **Best and worst assignment and working conditions.** Best assignment is a skilled, rested worker on consistent chores with timely health checks; worst is a sub-0.5 worker, an unassigned specialty on a stock operation, or missed quarantine/movement checks. Verify the skill floor is enforced at assignment and that a missing specialty blocks the operation with a specific rejection rather than a silent default. Check fatigue tracks on the underlying worker via `updateWorkerDay`.

3. **Skills, certifications and training.** Verify `workerSkillFactor` applies to stock work, `trainWorker` can bring a worker to 0.5, and `attemptCertification`/`CERT_EXAM_IDS` grant any vet/vaccinate certs the duties require. Check specialty assignment via `manage_workforce` is distinct from training and that there is **no separate stockperson wage band** — pay flows from the hired role's band through `settleWorkerPay`.

4. **Scheduling, capacity and duties.** Verify `setStandingDuty` and `capacityResourcesForState` budget chores, BCS scoring, FEC drench, footbath/shear relief and checks. Check that `night_check`/`lambing_watch` style muster tasks carry `night_work` exposure, that `updateWorkerDay` accrues fatigue and that missed biosecurity or movement checks are visible at the night pass rather than silently skipped.

5. **Task assignment and review/delegation authority.** Verify stock operations bind through `TASK_KIND_SPECS` and `delegateWorkOrder` when the specialty matches, and that `verifyTask` routes health-sensitive results under owner or foreman review. Check that a worker without the specialty cannot bind to a stock operation and that a rejected binding does not fabricate a health outcome or consume supplies.

6. **Payroll, morale and retention.** Verify `settleWorkerPay` pays the underlying worker from the correct hired band (no stockperson band), with overtime where applicable, and that `payrollPenaltyCents` and `workersCompPremiumCents` apply. Check `moraleBand`/`resignationRisk` are live and that a quit on a muster day leaves duties recoverable rather than silently dropping herd health.

7. **Safety, PPE and health.** Verify `rollInjury` can injure the worker and `workerAvailable` gates out an injured stockperson. Check that biosecurity and PPE gates for deadstock disposal, quarantine and vet duties are real, that `night_work` exposure interacts with fatigue, and that a biosecurity breach produces a concrete herd-health consequence rather than a notice.

8. **Performance, coaching and autonomy.** Verify `workerPerformanceTier`, `coachWorker` and `warnWorker` persist performance for the underlying worker and that performance feeds `workerSkillFactor` or health outcomes. Check `setAutonomyPolicy` governs review of delegated stock results and that a failed health review is recoverable.

9. **Stockperson duties and interactions with herds, crops, machines and stakeholders.** Verify the specific duties reach real herd state and herd-health diagnostics: BCS scores change, FEC drench reduces parasite load, footbath/shear relief changes welfare, quarantine isolates disease, movement checks update location/compliance, deadstock disposal removes a biohazard, and biosecurity gates hold. Check `buildObservation` reports specialty, skill, duties done, diagnostic readings and the next enabling tool, so the agent can see a looming health issue.

10. **Failure modes: no-show, injury, quit, failed review, gate rejection.** Verify `noShowProbFor`, `rollInjury` and `resignationRisk` remove availability and that duties stay queued or reassignable. Check that a missed check, a biosecurity breach, a failed health review, a sub-skill assignment and an overloaded muster each produce a specific non-destructive outcome, and that none mint cash or crash the harness.

11. **Observation, status and the next enabling tool.** Verify `buildObservation`/`runTick` disclose specialty, skill, duties, fatigue, hours, diagnostic readings, biosecurity status and blocked work, and that the tool surfaces the next enabling action (assign specialty, train, rest, reassign a missed duty, re-run a diagnostic). Check alerts name the exact gate that closed and that no hidden state is required to recover.

12. **Economics, profit, invariants and repeatability.** Reconcile a fixed-seed 365-day season through the underlying worker's wages, treatment costs and avoided herd losses from health outcomes, minus payroll penalties and workers comp. Repeat a second season to prove specialty assignment, skill and herd-health diagnostics persist, and prove guard paths fail safely. Report technical support and economic viability separately; do not infer stockperson profitability from the scripted reference or one seed.

## 4. Verify reality against intent in the codebase

Re-derive reality from current code. Start at `TOOL_REGISTRY`, follow `providerVisibleTools`/`exportToolSchemas`, `availableToolsForState`, `validateToolArgs`/`normalizeToolArgKeys`, and `invokeTool`, then trace handler → engine mutation → scheduler/Night → observation → ledger/scoring → invariants. Search for callers of every named helper. Check success and rejection/rollback paths, duplicate registrations, schema parity, caller-controlled economics, units and integer quantities, ID uniqueness, phase/horizon boundaries, and persistence across a tick.

Specifically verify:

- `src/farmbench/engine/workforce.ts#WORKER_SPECIALTIES`, `src/farmbench/engine/workforce.ts#workerSkillFactor`, `src/farmbench/engine/workforce.ts#setStandingDuty`, `src/farmbench/engine/workforce.ts#CERT_EXAM_IDS`, `src/farmbench/engine/workforce.ts#attemptCertification` — that `stockperson` minSkill 0.5 is defined and that specialty/skill assignment is real.
- `src/farmbench/engine/labor.ts#WorkerState`, `src/farmbench/engine/labor.ts#workerAvailable`, `src/farmbench/engine/labor.ts#updateWorkerDay`, `src/farmbench/engine/labor.ts#settleWorkerPay`, `src/farmbench/engine/labor-system.ts#createLaborSystem`, `src/farmbench/engine/labor-system.ts#runNightDomainPasses`, `src/farmbench/engine/labor-system.ts#rollInjury` — that the underlying worker ages, is paid from a hired band and can be injured.
- `src/farmbench/engine/labour-management.ts#hireWorker`, `src/farmbench/engine/labour-management.ts#trainWorker`, `src/farmbench/engine/labour-management.ts#payrollPenaltyCents`, `src/farmbench/engine/labour-management.ts#workersCompPremiumCents`, `src/farmbench/engine/labour-ramp.ts#ONBOARDING_RAMP_DAYS` — that manage_workforce assignment and training are wired with costs.
- `src/farmbench/engine/task-assignments.ts#TASK_KIND_SPECS`, `src/farmbench/engine/task-assignments.ts#noShowProbFor`, `src/farmbench/engine/scheduler/capacity.ts#capacityResourcesForState`, `src/farmbench/engine/delegation.ts#delegateWorkOrder`, `src/farmbench/engine/delegation.ts#verifyTask`, `src/farmbench/engine/scheduler/index.ts#operatorQualifiedForOperation` — that `SPECIALTY_FOR_OPERATION` gating binds stock work only to a stockperson.
- `src/farmbench/engine/crew-morale.ts#moraleBand`, `src/farmbench/engine/crew-morale.ts#resignationRisk`, `src/farmbench/engine/worker-performance.ts#workerPerformanceTier`, `src/farmbench/engine/worker-performance.ts#coachWorker`, `src/farmbench/engine/worker-performance.ts#warnWorker`, `src/farmbench/engine/worker-performance.ts#setAutonomyPolicy` — that retention, performance and review are live.
- `src/farmbench/tools/registry/labor.ts#laborToolEntries`, `src/farmbench/tools/registry/labor-payroll.ts#laborPayrollToolEntries`, `src/farmbench/tools/registry/labor-performance.ts#laborPerformanceToolEntries`, `src/farmbench/tools/registry/workforce.ts#workforceToolEntries` — that hire, payroll, performance and workforce (manage_workforce) tools are exposed once with complete schemas.
- `src/farmbench/engine/tick.ts#runTick`, `src/farmbench/engine/observe.ts#buildObservation`, `src/farmbench/engine/ledger.ts#postLedgerEntry`, `src/farmbench/engine/scoring.ts#scoreFarmRun`, `src/farmbench/engine/state/invariants.ts#assertStateInvariants` — that specialty, herd diagnostics and costs survive the tick and year boundary.

## 5. Scope guardrails

Keep scope focused on the `stockperson` specialty and the stock-handling systems that make it work. Audit the underlying hired worker, herds and health programmes only where a stockperson action directly depends on them. The specialty is not a role string and has no separate wage band; do not fabricate one. **Workers are treated strictly as working capacity: they turn up for work on time and disappear at the end of the day. There is no home life, housing, family, off-duty time or off-farm simulation, and `night_work` is a work-exposure attribute, not an off-duty simulation.** If a mechanic is documented but advisory-only or unwired, finding and documenting that gap is the point of the audit, not a failure of the prompt.

## 6. Deliverables

Use one overall verdict: **Fully functional**, **Partially functional**, **Not functional**, or **Not verifiable**. Give separate technical-support and economic results. A source-only audit may establish a defect or an impossibility, but must not claim runtime success.

Write results to `prompt_results/entity-readiness/workers/stockperson/` under `prompt_results/`, never to an earlier audit folder. Include a `README.md` index, one document per section-3 stage, `findings-and-fixes.md`, and `verification.md`. Each stage needs an evidence matrix and the complete trace above. Rank findings as Critical (core-loop blocker, state corruption, harness crash or money mint), High (advertised capability dead, materially misleading, economically exploitable or major compliance gap), Medium (partial mechanic, hidden state or material agent friction), or Low (localized schema/document/helper drift). Every finding needs an exact file/symbol fix and a proposed positive and negative regression scenario. Do not modify source, tests, catalogs, configuration or `lat.md/` during the audit.

## Current implementation notes (post-remediation)

New/renamed symbols: `src/farmbench/engine/delegation.ts#FOREMAN_CRITICAL_OVERRIDE_MIN_SCORE`, `src/farmbench/engine/workforce.ts#MAX_SPEND_AUTHORITY_CENTS`, `src/farmbench/engine/reputation.ts#regulatorStandingView`, `src/farmbench/engine/work-windows.ts#workWindowGateForOrder`.
Changed files: `src/farmbench/engine/workforce.ts`, `src/farmbench/engine/delegation.ts`, `src/farmbench/engine/reputation.ts`, `src/farmbench/engine/labor-system.ts`, `src/farmbench/engine/work-windows.ts`, `src/farmbench/engine/scheduler/capacity.ts`, `src/farmbench/engine/community.ts`.
Resolved in current source (do not re-report as open):
- Audit now-fixed items hold: per-role wage bands, the overtime multiplier, `orderHours = 0` at Night, named-lessor standing in NAV, supplier/buyer standing, and certification gates.
- Standing duties use present/late/no_show status and stock duties are gated by `SPECIALTY_FOR_CARE_TASK`/`SPECIALTY_TASK_REQUIREMENTS`.
- `MAX_SPEND_AUTHORITY_CENTS` bounds delegated spend and `regulatorStandingView` publishes standing on the observation path.
Remaining caveat: STK-01..STK-09 were still OPEN in the matching audit, led by STK-01 (Night duty rounds bypass care-task cost and domain settlement). No runtime probe was performed.
