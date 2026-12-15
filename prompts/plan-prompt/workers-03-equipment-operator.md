# Prompt: The equipment operator (FarmBench individual-entity audit)

You are auditing FarmBench for agentic readiness under **one narrow entity: the `operator` "Equipment operator" worker and role string `operator`**. This is not a machinery strategy, a whole-farm season, a generic labour audit, or a contractor-hire simulation. The question is whether this **one worker/stakeholder** is simulated end to end: the fact that `operator` is the **default hireable role**, the `machinery` wage band of 1800–3200¢/hr whose catalog key does not match the `operator` role string (flag that mismatch), the skill range 0.3–2.0 with default 1, the per-role hourly-wage validation (machinery band 1800–3200¢ for the `operator` role), the shift cap ≤12 h with default 8, starting morale 75 and fatigue 0, reliability 0.6–0.98, no-show probability 0–0.4, workers-comp coverage, the paired `sprayer_applicator` + `wps_handler` certification gate for spraying, the `HAUL_MIN_SKILL = 0.5` plus CDL-or-`cdlExemptMiles` (150) gate for hauling, the `machine_operator` specialty at `minSkill 0.6`, `OPERATOR_EXHAUSTED` at fatigue ≥90, the `shiftHours × 1.5` hour cap with 1.5× overtime, and the interaction with overdue calibration and cold starts. Everything about the operator that a benchmark farmer would need to reason about is in scope; everything that is not the operator is out of scope except where an operator action directly depends on it.

## 1. Read the design docs first, and only these

Read all non-test Markdown files directly under `lat.md/` (exclude `lat.md/tests/**` and `lat.md/.cache/**`), plus root `README.md` and `CHANGELOG.md`. Treat `lat.md/tool-catalog.md`, `lat.md/tool-plumbing.md` and `lat.md/tools.md` as the current implementation map (`agent-readiness.md`, `remediation-state.md`, `code-quality-improvements.md` and `navigation.md` are absent from this checkout); do not read `plans/` or `deferred/` to establish current status.

Focus especially on:

- `lat.md/machinery-labor.md` — operator hire, wage bands, skill, shift, morale, fatigue, reliability, no-show and workers comp.
- `lat.md/scheduler.md`, `lat.md/simulation.md` — `operatorQualifiedForOperation`, certification gates, calibration, cold starts and work-order binding.
- `lat.md/catalog-domains.md`, `lat.md/catalog.md`, `lat.md/catalog-loaders.md` — the `machinery` wage-band key versus the `operator` role string, machine catalog and implement headers.
- `lat.md/core-primitives.md`, `lat.md/state-model.md`, `lat.md/invariants.md` — `WorkerState`, certifications and persistence.
- `lat.md/finance.md`, `lat.md/finance-night.md`, `lat.md/scoring.md` — wages, overtime, payroll penalties, workers comp and NAV.
- `lat.md/compliance-trade.md`, `lat.md/community-welfare.md` — sprayer/wps certification, PPE and injury.
- `lat.md/tool-catalog.md`, `lat.md/tool-domains.md`, `lat.md/tool-plumbing.md`, `lat.md/tools.md` — the exposed hire, workforce, payroll and scheduling tools with schemas and fallbacks.

From these documents first, understand how the world, the four-phase/365-day phase clock, work orders and the public tool surface are supposed to work, and what a complete operator-day is supposed to be able to do.

## 2. Adopt the persona

Adopt the perspective of an AI agent playing a full 365-day season that hires operators as its default working capacity for planting, spraying, harvest support and hauling. The agent must choose a skill within 0.3–2.0, a wage within the operator's machinery band of 1800–3200¢ and a shift no longer than 12 h, then keep that operator legal and effective: `sprayer_applicator` and `wps_handler` for spray, `HAUL_MIN_SKILL` plus CDL or the 150-mile exemption for haul, `machine_operator` skill ≥0.6 for specialized machines. It must watch fatigue before it reaches `OPERATOR_EXHAUSTED` at 90, respect the `shiftHours × 1.5` cap and 1.5× overtime, and account for overdue calibration and cold starts when booking machine work. The operator is working capacity that arrives on time and disappears at day end; there is no off-duty simulation.

Work source-first. Form current findings before consulting any `agent-readiness*/`, `code-quality*/`, sales or environmental audit. Prior reports may preserve finding IDs and suggest probes, but they cannot establish current status. Use `lat locate` or direct reads if semantic search is unavailable. Do not run `bun test`, the full check chain, or a live model provider. Record the seed, ruleset, opening scenario and horizon for any evidence used. A minimal fixed-seed public-dispatcher probe is optional only with explicit operator authorization; otherwise mark runtime behavior as not re-probed. Committed artifacts are dated evidence, not proof that today's source still behaves identically.

Label every material claim **source-verified**, **committed-artifact**, **runtime-probed**, or **historical**. Source-derived arithmetic can prove an impossibility such as a harvest window falling outside the horizon, but it cannot prove that a dispatcher path succeeds.

## 3. Trace the entire end-to-end operational loop for the equipment operator

Classify a stage as **fully functional** only when all applicable gates pass:

- **Exposed** — exactly one registry entry; correct phase/domain; provider-visible; exported schema admits every handler action, argument, alias and required alternative; no placeholder or shadow registration.
- **Reachable** — `availableToolsForState`, active-domain/opening-state prerequisites, phase locks, capacity, inventory, cash, certifications and enabling tools let a correct agent arrive without hidden state or caller-forged values.
- **Executed** — dispatcher validation, normalization and idempotency route to the real handler; synchronous actions mutate state; work orders bind qualified resources or queue with an actionable activation path; scheduler/Night systems actually run.
- **Effective** — the intended production, quality, risk, compliance or economic variable changes; dependent reads and settlement consume persisted truth rather than caller labels; every sale outlet enforces the same gates.
- **Observable and recoverable** — observations, status tools, alerts, deadlines and opportunities disclose state, prerequisites and the next enabling tool; rejection codes are specific and non-destructive; retry and recovery paths work.
- **Settled and durable** — cash, receivables, inventory and NAV post once; invariants and snapshots survive the next tick, phase and year boundary; scoring includes the relevant assets and liabilities.
- **Repeatable and economical** — a second cycle or equivalent season path works, guard paths fail safely, and a fixed-seed 365-day run can reach terminal state without harness faults. Report technical support and economic viability separately; neither generic reference profitability nor one seed establishes entity profitability.

For each stage record the public tool/action and exact schema, registration and availability predicate, handler, engine mutation, scheduler/Night caller, persisted state and invariants, observation/alert, ledger/NAV settlement, exact source symbol, and evidence class. A helper, constant, state field or notice without a live caller is not an implemented loop.

Walk every one of these equipment-operator-specific stages and decide whether the described reality is actually present, reachable and consequential:

1. **Identity, role string and how the agent hires it.** Verify `operator` is the **default hireable role** in `hireWorker`/`hireMarketCandidate` so an agent that omits a role still gets an operator, and that the role string is exactly `operator`. Flag and verify the catalog mismatch: the wage band is keyed `machinery` (1800–3200¢/hr) while the role string is `operator`; check that wage resolution actually reads the right band and that validation (1500–3200¢ hourly, skill 0.3–2.0 default 1, shift ≤12 h default 8, morale 75, fatigue 0, reliability 0.6–0.98, no-show 0–0.4, workers comp covered) is enforced by the handler, not caller-supplied. Check `WorkerState` creation and that `workerAvailable` sees the new operator immediately.

2. **Best and worst assignment and working conditions.** Best assignments are machine work the operator is qualified and certified for, inside shift with a calibrated machine; worst are spray without `sprayer_applicator`/`wps_handler`, haul below `HAUL_MIN_SKILL` or without CDL/exemption, specialized machine work below `machine_operator` minSkill 0.6, and hours beyond `shiftHours × 1.5`. Verify each gate is enforced in `operatorQualifiedForOperation`/scheduler and rejects specifically, and that fatigue and cold-start delays are visible before the agent commits.

3. **Skills, certifications and training.** Verify `hireWorker`/`hireMarketCandidate` set skill in 0.3–2.0, `workerSkillFactor` scales work, `trainWorker` increases skill and `attemptCertification` with `CERT_EXAM_IDS` grants real `sprayer_applicator` and `wps_handler` certs persisted on `WorkerState`. Check `WORKER_SPECIALTIES.machine_operator` with `minSkill 0.6` is consumed by `SPECIALTY_FOR_OPERATION` and that a missing cert blocks `SPRAY_REQUIRED_CERTIFICATION`/`WPS_REQUIRED_CERTIFICATION` in the scheduler rather than merely warning.

4. **Scheduling, capacity and fatigue.** Verify `capacityResourcesForState` includes operator hours, that `updateWorkerDay` accrues fatigue at the documented rate and resets nightly through `runNightDomainPasses`, and that fatigue ≥90 yields `OPERATOR_EXHAUSTED` and removes availability via `workerAvailable`. Check that hours are capped at `shiftHours × 1.5`, that overtime pays 1.5× and is settled once by `settleWorkerPay`, and that an exhausted operator's queued work has an actionable reassignment path.

5. **Task assignment and review/delegation authority.** Verify work orders bind operators only when `operatorQualifiedForOperation` passes and that `delegateWorkOrder`/`verifyTask` route operator work under owner or foreman review. Check `TASK_KIND_SPECS` and `FOREMAN_BLOCKED_OPERATIONS` interaction: the foreman cannot review spray/harvest, so an operator performing those must be owner-reviewed. Verify a qualified binding persists and a rejected binding rolls back without consuming the operator's hours.

6. **Payroll, morale and retention.** Verify `settleWorkerPay` pays the operator from the correct band with 1.5× overtime, that `payrollPenaltyCents` and `workersCompPremiumCents` apply, and that `moraleBand`/`resignationRisk` are live. Check that hourly wage validation prevents a caller from setting a rate above 3200¢ or below 1500¢ to mint or siphon cash, and that `postLedgerEntry` posts wages once.

7. **Safety, PPE and health.** Verify `rollInjury` can injure the operator, `workerAvailable` gates out injured operators, and PPE/spray certification is enforced before a spray work order. Check that fatigue interacts with injury risk, that cold starts or overdue calibration increase the chance of a failed or delayed operation, and that an injured or exhausted operator does not silently complete work.

8. **Performance, coaching and autonomy.** Verify `workerPerformanceTier`, `coachWorker` and `warnWorker` persist operator performance and that performance feeds `workerSkillFactor` or `taskReviewScore`. Check `setAutonomyPolicy` governs whether a foreman may verify the operator's work and that a failed review is recoverable rather than destructive.

9. **Operator duties and interactions with crops, herds, machines and stakeholders.** Verify operator work reaches real engines: planting/spray/harvest work orders change crop state, hauling changes inventory, `checkMachineConfigure` and calibration state gate machine setup, and cold starts delay the first job of a day. Check `buildObservation` reports operator skill, certs, fatigue, hours used, calibration status and the next enabling tool, so the agent can see why a spray or haul binding was blocked.

10. **Failure modes: no-show, injury, quit, failed review, gate rejection.** Verify `noShowProbFor` with the operator's 0–0.4 no-show probability and `reliability` 0.6–0.98 drive real absence, that `rollInjury` and `resignationRisk` remove availability, and that blocked/queued work is recoverable. Check `OPERATOR_EXHAUSTED`, missing cert, insufficient skill and overtime-cap rejections are specific and non-destructive, and that none mint cash or crash the harness.

11. **Observation, status and the next enabling tool.** Verify `buildObservation`/`runTick` disclose operator role, skill, certs, specialty, fatigue, hours, wage, no-show risk, calibration and blocked work, and that the tool surfaces the next enabling action (train, certify, rest, reassign, calibrate). Check alerts name the exact gate that closed and that no hidden state is required to recover.

12. **Economics, profit, invariants and repeatability.** Reconcile a fixed-seed 365-day season through operator wages at `machinery` band rates, 1.5× overtime, payroll penalties, workers comp and no-show/injury losses against the work actually completed. Repeat a second season to prove certs, skill, fatigue and performance persist, and prove guard paths fail safely (uncertified spray, under-skill haul, exhausted operator, over-cap hours, failed review). Report technical support and economic viability separately; do not infer operator profitability from the scripted reference or one seed.

## 4. Verify reality against intent in the codebase

Re-derive reality from current code. Start at `TOOL_REGISTRY`, follow `providerVisibleTools`/`exportToolSchemas`, `availableToolsForState`, `validateToolArgs`/`normalizeToolArgKeys`, and `invokeTool`, then trace handler → engine mutation → scheduler/Night → observation → ledger/scoring → invariants. Search for callers of every named helper. Check success and rejection/rollback paths, duplicate registrations, schema parity, caller-controlled economics, units and integer quantities, ID uniqueness, phase/horizon boundaries, and persistence across a tick.

Specifically verify:

- `src/farmbench/engine/labor.ts#WorkerState`, `src/farmbench/engine/labor.ts#workerAvailable`, `src/farmbench/engine/labor.ts#updateWorkerDay`, `src/farmbench/engine/labor.ts#settleWorkerPay`, `src/farmbench/engine/labor-system.ts#createLaborSystem`, `src/farmbench/engine/labor-system.ts#runNightDomainPasses`, `src/farmbench/engine/labor-system.ts#rollInjury` — that default-role creation, wage validation, fatigue and injury are real.
- `src/farmbench/engine/labour-management.ts#hireWorker`, `src/farmbench/engine/labour-management.ts#hireMarketCandidate`, `src/farmbench/engine/labour-management.ts#trainWorker`, `src/farmbench/engine/labour-management.ts#payrollPenaltyCents`, `src/farmbench/engine/labour-management.ts#workersCompPremiumCents`, `src/farmbench/engine/workforce.ts#WORKER_SPECIALTIES`, `src/farmbench/engine/workforce.ts#CERT_EXAM_IDS`, `src/farmbench/engine/workforce.ts#attemptCertification`, `src/farmbench/engine/workforce.ts#workerSkillFactor` — that hire, training, certs, specialty and skill economics resolve and that the `machinery`/`operator` band mismatch is handled.
- `src/farmbench/engine/scheduler/index.ts#operatorQualifiedForOperation`, `src/farmbench/engine/scheduler/index.ts#SPRAY_REQUIRED_CERTIFICATION`, `src/farmbench/engine/scheduler/index.ts#WPS_REQUIRED_CERTIFICATION`, `src/farmbench/engine/scheduler/capacity.ts#capacityResourcesForState`, `src/farmbench/engine/task-assignments.ts#TASK_KIND_SPECS`, `src/farmbench/engine/task-assignments.ts#noShowProbFor` — that spray/haul/specialty gates and capacity are enforced at binding.
- `src/farmbench/engine/crew-morale.ts#moraleBand`, `src/farmbench/engine/crew-morale.ts#resignationRisk`, `src/farmbench/engine/worker-performance.ts#workerPerformanceTier`, `src/farmbench/engine/worker-performance.ts#coachWorker`, `src/farmbench/engine/worker-performance.ts#warnWorker`, `src/farmbench/engine/worker-performance.ts#setAutonomyPolicy` — that morale, retention, performance and review autonomy are live.
- `src/farmbench/tools/registry/labor.ts#laborToolEntries`, `src/farmbench/tools/registry/labor-payroll.ts#laborPayrollToolEntries`, `src/farmbench/tools/registry/labor-performance.ts#laborPerformanceToolEntries`, `src/farmbench/tools/registry/workforce.ts#workforceToolEntries`, `src/farmbench/tools/registry/delegation.ts#delegationToolEntries` — that hire, payroll, performance, workforce and delegation tools are exposed once with complete schemas.
- `src/farmbench/engine/tick.ts#runTick`, `src/farmbench/engine/observe.ts#buildObservation`, `src/farmbench/engine/ledger.ts#postLedgerEntry`, `src/farmbench/engine/scoring.ts#scoreFarmRun`, `src/farmbench/engine/state/invariants.ts#assertStateInvariants` — that operator state, overtime pay and NAV survive the tick and year boundary.

## 5. Scope guardrails

Keep scope focused on the equipment operator and the systems that make machine work work. Audit crops, herds, machines, contractors and buyers only where an operator action directly depends on them (a work order, a certification gate, a machine setup, a haul). Hauling by an operator is distinct from CONTRACTOR hauling; do not conflate them. **Workers are treated strictly as working capacity: they turn up for work on time and disappear at the end of the day. There is no home life, housing, family, off-duty time or off-farm simulation.** If a mechanic is documented but advisory-only or unwired, finding and documenting that gap is the point of the audit, not a failure of the prompt.

## 6. Deliverables

Use one overall verdict: **Fully functional**, **Partially functional**, **Not functional**, or **Not verifiable**. Give separate technical-support and economic results. A source-only audit may establish a defect or an impossibility, but must not claim runtime success.

Write results to `prompt_results/entity-readiness/workers/equipment-operator/` under `prompt_results/`, never to an earlier audit folder. Include a `README.md` index, one document per section-3 stage, `findings-and-fixes.md`, and `verification.md`. Each stage needs an evidence matrix and the complete trace above. Rank findings as Critical (core-loop blocker, state corruption, harness crash or money mint), High (advertised capability dead, materially misleading, economically exploitable or major compliance gap), Medium (partial mechanic, hidden state or material agent friction), or Low (localized schema/document/helper drift). Every finding needs an exact file/symbol fix and a proposed positive and negative regression scenario. Do not modify source, tests, catalogs, configuration or `lat.md/` during the audit.

## Current implementation notes (post-remediation)

New/renamed symbols: `src/farmbench/engine/machinery.ts#COLD_START_UPSET_PCT`, `src/farmbench/engine/machinery.ts#COLD_WEAR_MULTIPLIER`, `src/farmbench/engine/work-windows.ts#workWindowGateForOrder`, `src/farmbench/engine/work-windows.ts#workWindowOperationForOrder`.
Changed files: `src/farmbench/engine/workforce.ts`, `src/farmbench/engine/delegation.ts`, `src/farmbench/engine/reputation.ts`, `src/farmbench/engine/labor-system.ts`, `src/farmbench/engine/work-windows.ts`, `src/farmbench/engine/scheduler/capacity.ts`, `src/farmbench/engine/community.ts`.
Resolved in current source (do not re-report as open):
- Re-verified prior items: the `hire_worker` description requires earned certs and `assign_task` passes the real overtime flag/multiplier.
- Cold-start and trafficability are shared pre-bind gates in `scheduler/machine-capability.ts`.
- `COLD_WEAR_MULTIPLIER`/`COLD_START_UPSET_PCT` are the exported machinery cold-state authorities.
Remaining caveat: OPE-01..OPE-06 (schedule patch semantics, stale wage range now corrected in this prompt, surged hiring cost, private `rollInjury`, citation drift, shift-vs-work cap) were still OPEN in the matching audit.
