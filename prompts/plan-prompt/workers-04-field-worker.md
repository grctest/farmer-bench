# Prompt: The field worker (FarmBench individual-entity audit)

You are auditing FarmBench for agentic readiness under **one narrow entity: the `field` "Field worker" and role string `field`**. This is not a crop enterprise, a planting strategy, a generic labour audit, or a whole-farm season. The question is whether this **one worker/stakeholder** is simulated end to end: the `field` wage band of 1500–2600¢/hr, crop work orders plus scouting, the `soil_test` direct action with its 1–3 day result latency, irrigation and harvest support, `FIELD_WORK_MIN_SKILL = 0.5`, the 14-day onboarding ramp with a 1.25× hours multiplier and a 1.5× multiplier for vague instructions, fatigue accrual of `5 × max(0, hours − 8)` with 12 points of nightly recovery, and the way field labour changes real crop and soil state. Everything about the field worker that a benchmark farmer would need to reason about is in scope; everything that is not the field worker is out of scope except where a field action directly depends on it.

## 1. Read the design docs first, and only these

Read all non-test Markdown files directly under `lat.md/` (exclude `lat.md/tests/**` and `lat.md/.cache/**`), plus root `README.md` and `CHANGELOG.md`. Treat `lat.md/agent-readiness.md`, `lat.md/remediation-state.md`, `lat.md/code-quality-improvements.md`, `lat.md/tool-catalog.md`, `lat.md/tool-plumbing.md`, `lat.md/tools.md`, and `lat.md/navigation.md` as the current implementation map; do not read `plans/` or `deferred/` to establish current status.

Focus especially on:

- `lat.md/machinery-labor.md` — field worker hire, wage band, skill, onboarding ramp, fatigue, no-show and morale.
- `lat.md/crops.md`, `lat.md/crop-operations.md` — crop work orders, scouting, soil tests, irrigation, harvest support and nutrient/soil reads.
- `lat.md/land-water.md`, `lat.md/precision-agronomy.md` — soil sampling, `soil_test` latency and irrigation scheduling.
- `lat.md/scheduler.md`, `lat.md/simulation.md` — `FIELD_WORK_MIN_SKILL`, work-order binding, capacity and the day/night phase clock.
- `lat.md/core-primitives.md`, `lat.md/state-model.md`, `lat.md/invariants.md` — `WorkerState`, pending soil-test results and persistence.
- `lat.md/finance.md`, `lat.md/finance-night.md`, `lat.md/scoring.md` — wages, onboarding inefficiency, payroll, settlement and NAV.
- `lat.md/tool-catalog.md`, `lat.md/tool-domains.md`, `lat.md/tool-plumbing.md`, `lat.md/tools.md` — the exposed hire, workforce, payroll and crop-action tools with schemas and fallbacks.

From these documents first, understand how the world, the four-phase/365-day phase clock, work orders and the public tool surface are supposed to work, and what a complete field-worker-day is supposed to be able to do.

## 2. Adopt the persona

Adopt the perspective of an AI agent playing a full 365-day season that hires field workers to execute crop work orders, scout, pull soil tests, irrigate and support harvest. The agent must assign only work above `FIELD_WORK_MIN_SKILL = 0.5`, budget the 14-day onboarding ramp where each hour of a new worker counts 1.25× (and vague instructions 1.5×), and watch fatigue that climbs by `5 × max(0, hours − 8)` and recovers 12 per night. It must treat the `soil_test` action as a real direct action whose result arrives 1–3 days later, not an instant answer, and must see that field work actually changes crop and soil state rather than producing notices. The field worker is working capacity that arrives on time and disappears at day end; there is no off-duty simulation.

Work source-first. Form current findings before consulting any `agent-readiness*/`, `code-quality*/`, sales or environmental audit. Prior reports may preserve finding IDs and suggest probes, but they cannot establish current status. Use `lat locate` or direct reads if semantic search is unavailable. Do not run `bun test`, the full check chain, or a live model provider. Record the seed, ruleset, opening scenario and horizon for any evidence used. A minimal fixed-seed public-dispatcher probe is optional only with explicit operator authorization; otherwise mark runtime behavior as not re-probed. Committed artifacts are dated evidence, not proof that today's source still behaves identically.

Label every material claim **source-verified**, **committed-artifact**, **runtime-probed**, or **historical**. Source-derived arithmetic can prove an impossibility such as a harvest window falling outside the horizon, but it cannot prove that a dispatcher path succeeds.

## 3. Trace the entire end-to-end operational loop for the field worker

Classify a stage as **fully functional** only when all applicable gates pass:

- **Exposed** — exactly one registry entry; correct phase/domain; provider-visible; exported schema admits every handler action, argument, alias and required alternative; no placeholder or shadow registration.
- **Reachable** — `availableToolsForState`, active-domain/opening-state prerequisites, phase locks, capacity, inventory, cash, certifications and enabling tools let a correct agent arrive without hidden state or caller-forged values.
- **Executed** — dispatcher validation, normalization and idempotency route to the real handler; synchronous actions mutate state; work orders bind qualified resources or queue with an actionable activation path; scheduler/Night systems actually run.
- **Effective** — the intended production, quality, risk, compliance or economic variable changes; dependent reads and settlement consume persisted truth rather than caller labels; every sale outlet enforces the same gates.
- **Observable and recoverable** — observations, status tools, alerts, deadlines and opportunities disclose state, prerequisites and the next enabling tool; rejection codes are specific and non-destructive; retry and recovery paths work.
- **Settled and durable** — cash, receivables, inventory and NAV post once; invariants and snapshots survive the next tick, phase and year boundary; scoring includes the relevant assets and liabilities.
- **Repeatable and economical** — a second cycle or equivalent season path works, guard paths fail safely, and a fixed-seed 365-day run can reach terminal state without harness faults. Report technical support and economic viability separately; neither generic reference profitability nor one seed establishes entity profitability.

For each stage record the public tool/action and exact schema, registration and availability predicate, handler, engine mutation, scheduler/Night caller, persisted state and invariants, observation/alert, ledger/NAV settlement, exact source symbol, and evidence class. A helper, constant, state field or notice without a live caller is not an implemented loop.

Walk every one of these field-worker-specific stages and decide whether the described reality is actually present, reachable and consequential:

1. **Identity, role string and how the agent hires it.** Verify the role string is exactly `field`, that `hireWorker`/`hireMarketCandidate` create a `WorkerState` with the `field` wage band of 1500–2600¢/hr, and that `workerAvailable` sees the new worker. Check the `field` band is distinct from `machinery`, `livestock` and `logistics` bands and that wage validation prevents a caller from setting a rate outside the band. Verify no hire path silently upgrades a field worker to `operator` or another role.

2. **Best and worst assignment and working conditions.** Best assignments are crop work orders, scouting, irrigation and harvest support above `FIELD_WORK_MIN_SKILL = 0.5` with clear instructions; worst are sub-skill work, vague instructions during the ramp (1.5× hours), and hours beyond 8 that drive fatigue. Verify the skill gate is enforced in work-order binding, that instruction clarity is a real input to the hours multiplier, and that fatigue accrues from the documented `5 × max(0, hours − 8)` formula rather than a generic rate.

3. **Skills, certifications and training.** Verify `workerSkillFactor` scales field work and that `trainWorker` raises skill from its starting value, with `WORKER_SPECIALTIES` and `CERT_EXAM_IDS` relevant only where a field task needs them. Check `FIELD_WORK_MIN_SKILL = 0.5` is consumed by `TASK_KIND_SPECS`/scheduler so an under-skilled worker cannot be bound, and that training has a real cost and a persisted skill gain.

4. **Scheduling, capacity and fatigue: the 14-day ramp.** Verify `ONBOARDING_RAMP_DAYS = 14` is live and that a worker inside the ramp consumes 1.25× hours, with 1.5× for vague instructions, in `capacityResourcesForState`. Check that `updateWorkerDay` adds `5 × max(0, hours − 8)` fatigue and that `runNightDomainPasses` subtracts 12 at night, that the ramp day count persists across a tick, and that a capacity plan that ignores the ramp is visibly short.

5. **Task assignment and review/delegation authority.** Verify field work orders bind through `TASK_KIND_SPECS` and `delegateWorkOrder`, and that `verifyTask` routes field work under owner or foreman review where allowed. Check `FOREMAN_TASK_ALLOWLIST` interaction (field irrigation/fence-style tasks may be delegable, crop scouting may not) and that a rejected binding rolls back without consuming hours or producing a phantom completion.

6. **Payroll, morale and retention.** Verify `settleWorkerPay` pays the `field` band once, with overtime where applicable, and that `payrollPenaltyCents` and `workersCompPremiumCents` apply. Check `moraleBand`/`resignationRisk` are live and that an inefficiencies-from-ramp cost is economically visible: a new worker costs more per unit of work than a trained one. Verify `postLedgerEntry` posts wages once.

7. **Safety, PPE and health.** Verify `rollInjury` can injure the field worker and `workerAvailable` gates out injured workers, that fatigue interacts with injury risk, and that an injured worker's queued work remains recoverable. Check any PPE/spray-adjacent gate for field tasks is real, and that the nightly recovery of 12 is applied only to surviving workers.

8. **Performance, coaching and autonomy.** Verify `workerPerformanceTier`, `coachWorker` and `warnWorker` persist field-worker performance and that performance feeds `workerSkillFactor` or `taskReviewScore`. Check `setAutonomyPolicy` governs whether a foreman may verify field work, that ramp status and performance are distinct, and that a failed review is recoverable.

9. **Field-worker duties and interactions with crops, herds, machines and stakeholders.** Verify the specific duties reach real state: crop work orders change crop/soil state, scouting updates crop observations, irrigation changes soil moisture through `land-water`, and `soil_test` is a direct action that writes a pending result resolved 1–3 days later by the night pass. Check `buildObservation` reports skill, ramp day, fatigue, hours, pending soil-test results and the next enabling tool, so the agent can plan around the 1–3 day latency rather than assuming instant data.

10. **Failure modes: no-show, injury, quit, failed review, gate rejection.** Verify `noShowProbFor` drives absence, `rollInjury` and `resignationRisk` remove availability, and queued work is recoverable. Check that a sub-skill assignment, a vague-instruction overrun, a ramp capacity shortfall, a failed review and a fatigue cap each reject specifically without minting cash or crashing the harness, and that a pending `soil_test` is not lost when a worker quits.

11. **Observation, status and the next enabling tool.** Verify `buildObservation`/`runTick` disclose field-worker role, skill, ramp day, fatigue, hours, band wage, no-show risk, pending soil tests and blocked work, and that the tool surfaces the next enabling action (train, clarify instructions, rest, reassign, read a matured soil test). Check alerts name the exact gate that closed and that no hidden state is required to recover.

12. **Economics, profit, invariants and repeatability.** Reconcile a fixed-seed 365-day season through field wages at `field` band rates, onboarding inefficiency (1.25×/1.5×), fatigue-driven lost capacity, payroll penalties and workers comp against crop work actually completed. Repeat a second season to prove ramp completion, skill, fatigue and soil-test latency state are durable, and prove guard paths fail safely. Report technical support and economic viability separately; do not infer field-worker profitability from the scripted reference or one seed.

## 4. Verify reality against intent in the codebase

Re-derive reality from current code. Start at `TOOL_REGISTRY`, follow `providerVisibleTools`/`exportToolSchemas`, `availableToolsForState`, `validateToolArgs`/`normalizeToolArgKeys`, and `invokeTool`, then trace handler → engine mutation → scheduler/Night → observation → ledger/scoring → invariants. Search for callers of every named helper. Check success and rejection/rollback paths, duplicate registrations, schema parity, caller-controlled economics, units and integer quantities, ID uniqueness, phase/horizon boundaries, and persistence across a tick.

Specifically verify:

- `src/farmbench/engine/labor.ts#WorkerState`, `src/farmbench/engine/labor.ts#workerAvailable`, `src/farmbench/engine/labor.ts#updateWorkerDay`, `src/farmbench/engine/labor.ts#settleWorkerPay`, `src/farmbench/engine/labor-system.ts#createLaborSystem`, `src/farmbench/engine/labor-system.ts#runNightDomainPasses`, `src/farmbench/engine/labor-system.ts#rollInjury` — that `5 × max(0, hours − 8)` fatigue, nightly −12 recovery and injury are real.
- `src/farmbench/engine/labour-ramp.ts#ONBOARDING_RAMP_DAYS`, `src/farmbench/engine/labour-management.ts#hireWorker`, `src/farmbench/engine/labour-management.ts#hireMarketCandidate`, `src/farmbench/engine/labour-management.ts#trainWorker`, `src/farmbench/engine/labour-management.ts#payrollPenaltyCents`, `src/farmbench/engine/labour-management.ts#workersCompPremiumCents` — that the 14-day ramp, 1.25×/1.5× multipliers and wage band are applied.
- `src/farmbench/engine/task-assignments.ts#TASK_KIND_SPECS`, `src/farmbench/engine/task-assignments.ts#noShowProbFor`, `src/farmbench/engine/scheduler/capacity.ts#capacityResourcesForState`, `src/farmbench/engine/workforce.ts#workerSkillFactor`, `src/farmbench/engine/workforce.ts#WORKER_SPECIALTIES` — that `FIELD_WORK_MIN_SKILL = 0.5` and ramp capacity are enforced at binding.
- `src/farmbench/engine/crew-morale.ts#moraleBand`, `src/farmbench/engine/crew-morale.ts#resignationRisk`, `src/farmbench/engine/worker-performance.ts#workerPerformanceTier`, `src/farmbench/engine/worker-performance.ts#coachWorker`, `src/farmbench/engine/worker-performance.ts#warnWorker`, `src/farmbench/engine/worker-performance.ts#setAutonomyPolicy`, `src/farmbench/engine/delegation.ts#delegateWorkOrder`, `src/farmbench/engine/delegation.ts#verifyTask` — that retention, performance and review are live for field work.
- `src/farmbench/tools/registry/labor.ts#laborToolEntries`, `src/farmbench/tools/registry/labor-payroll.ts#laborPayrollToolEntries`, `src/farmbench/tools/registry/labor-performance.ts#laborPerformanceToolEntries`, `src/farmbench/tools/registry/workforce.ts#workforceToolEntries` — that hire, payroll, performance and workforce tools are exposed once with complete schemas, including the `soil_test` action.
- `src/farmbench/engine/tick.ts#runTick`, `src/farmbench/engine/observe.ts#buildObservation`, `src/farmbench/engine/ledger.ts#postLedgerEntry`, `src/farmbench/engine/scoring.ts#scoreFarmRun`, `src/farmbench/engine/state/invariants.ts#assertStateInvariants` — that field state, soil-test latency and wages survive the tick and year boundary.

## 5. Scope guardrails

Keep scope focused on the field worker and the systems that make crop labour work. Audit crops, soil, herds, machines and buyers only where a field action directly depends on them (a work order, a soil test, an irrigation gate, a harvest-support task). **Workers are treated strictly as working capacity: they turn up for work on time and disappear at the end of the day. There is no home life, housing, family, off-duty time or off-farm simulation.** If a mechanic is documented but advisory-only or unwired, finding and documenting that gap is the point of the audit, not a failure of the prompt.

## 6. Deliverables

Use one overall verdict: **Fully functional**, **Partially functional**, **Not functional**, or **Not verifiable**. Give separate technical-support and economic results. A source-only audit may establish a defect or an impossibility, but must not claim runtime success.

Write results to `prompt_results/entity-readiness/workers/field-worker/` under `prompt_results/`, never to an earlier audit folder. Include a `README.md` index, one document per section-3 stage, `findings-and-fixes.md`, and `verification.md`. Each stage needs an evidence matrix and the complete trace above. Rank findings as Critical (core-loop blocker, state corruption, harness crash or money mint), High (advertised capability dead, materially misleading, economically exploitable or major compliance gap), Medium (partial mechanic, hidden state or material agent friction), or Low (localized schema/document/helper drift). Every finding needs an exact file/symbol fix and a proposed positive and negative regression scenario. Do not modify source, tests, catalogs, configuration or `lat.md/` during the audit.

## Current implementation notes (post-remediation)

New/renamed symbols: `src/farmbench/engine/delegation.ts#FOREMAN_CRITICAL_OVERRIDE_MIN_SCORE`, `src/farmbench/engine/workforce.ts#MAX_SPEND_AUTHORITY_CENTS`, `src/farmbench/engine/reputation.ts#regulatorStandingView`, `src/farmbench/engine/work-windows.ts#workWindowGateForOrder`.
Changed files: `src/farmbench/engine/workforce.ts`, `src/farmbench/engine/delegation.ts`, `src/farmbench/engine/reputation.ts`, `src/farmbench/engine/labor-system.ts`, `src/farmbench/engine/work-windows.ts`, `src/farmbench/engine/scheduler/capacity.ts`, `src/farmbench/engine/community.ts`.
Resolved in current source (do not re-report as open):
- Audit now-fixed items hold: per-role wage bands, the overtime multiplier, `orderHours = 0` at Night, named-lessor standing in NAV, supplier/buyer standing, and certification gates.
- FOR-01 is refined by `FOREMAN_CRITICAL_OVERRIDE_MIN_SCORE`: a high-scoring foreman can override a failed critical review instead of owner-only.
- `MAX_SPEND_AUTHORITY_CENTS` bounds delegated spend and `regulatorStandingView` publishes standing on the observation path.
Remaining caveat: flower-cutting-crew F-01..F-06 and the food-bank findings were still OPEN in the matching audits; re-verify before closing. No runtime probe was performed.
