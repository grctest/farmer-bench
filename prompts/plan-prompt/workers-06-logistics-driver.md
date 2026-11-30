# Prompt: The logistics driver (FarmBench individual-entity audit)

You are auditing FarmBench for agentic readiness under **one narrow entity: the `logistics` "Logistics driver" and role string `logistics`**. This is not a grain-marketing strategy, a freight contracting plan, a generic labour audit, or a whole-farm season. The question is whether this **one worker/stakeholder** is simulated end to end: the `logistics` wage band of 1700–3000¢/hr, the haul gate requiring skill ≥0.5 plus a CDL or a farm exemption within 150 miles (`cdlGateForHaul`, `FARM_CDL_EXEMPT_MILES`), the 25-short-ton grain-truck payload, the spring frost axle limit of 15,000 lb in Feb–Apr with an 80,000 lb GVW, elevator queue wait, a 5 L fuel reserve, and the explicit rule that per-diem is not simulated. Everything about the logistics driver that a benchmark farmer would need to reason about is in scope; everything that is not the logistics driver is out of scope except where a logistics action directly depends on it — and the driver must never be conflated with CONTRACTOR hauling.

## 1. Read the design docs first, and only these

Read all non-test Markdown files directly under `lat.md/` (exclude `lat.md/tests/**` and `lat.md/.cache/**`), plus root `README.md` and `CHANGELOG.md`. Treat `lat.md/agent-readiness.md`, `lat.md/remediation-state.md`, `lat.md/code-quality-improvements.md`, `lat.md/tool-catalog.md`, `lat.md/tool-plumbing.md`, `lat.md/tools.md`, and `lat.md/navigation.md` as the current implementation map; do not read `plans/` or `deferred/` to establish current status.

Focus especially on:

- `lat.md/machinery-labor.md` — logistics driver hire, wage band, skill, fatigue and morale.
- `lat.md/crop-operations.md`, `lat.md/marketing-channels.md`, `lat.md/events-markets.md` — hauling, elevator queues, freight and settlement.
- `lat.md/land-water.md`, `lat.md/spatial-realism.md` — road distance, frost axle limits, GVW and the 150-mile exemption radius.
- `lat.md/compliance-trade.md`, `lat.md/finance.md`, `lat.md/finance-night.md` — CDL/exemption compliance, fuel, freight cost and ledger settlement.
- `lat.md/core-primitives.md`, `lat.md/state-model.md`, `lat.md/invariants.md` — `WorkerState`, load/inventory state and persistence across a tick.
- `lat.md/tool-catalog.md`, `lat.md/tool-domains.md`, `lat.md/tool-plumbing.md`, `lat.md/tools.md` — the exposed hire, workforce, payroll and haul/sale tools with schemas and fallbacks.
- `lat.md/catalog-domains.md`, `lat.md/glossary.md` — the `logistics` role string versus CONTRACTOR hauling services.

From these documents first, understand how the world, the four-phase/365-day phase clock, work orders and the public tool surface are supposed to work, and what a complete logistics-driver-day is supposed to be able to do.

## 2. Adopt the persona

Adopt the perspective of an AI agent playing a full 365-day season that hires a logistics driver to move grain from field/bin to buyer. The agent must respect the `logistics` wage band of 1700–3000¢/hr, bind haul work only to a driver with skill ≥0.5 and either a CDL or a farm exemption inside 150 miles, load no more than the 25-short-ton payload, observe the 15,000 lb axle limit during Feb–Apr frost and the 80,000 lb GVW at all times, budget elevator queue wait and a 5 L fuel reserve, and never expect a per-diem line. It must keep this hired driver distinct from a CONTRACTOR haul service. The driver is working capacity that arrives on time and disappears at day end; there is no off-duty simulation.

Work source-first. Form current findings before consulting any `agent-readiness*/`, `code-quality*/`, sales or environmental audit. Prior reports may preserve finding IDs and suggest probes, but they cannot establish current status. Use `lat locate` or direct reads if semantic search is unavailable. Do not run `bun test`, the full check chain, or a live model provider. Record the seed, ruleset, opening scenario and horizon for any evidence used. A minimal fixed-seed public-dispatcher probe is optional only with explicit operator authorization; otherwise mark runtime behavior as not re-probed. Committed artifacts are dated evidence, not proof that today's source still behaves identically.

Label every material claim **source-verified**, **committed-artifact**, **runtime-probed**, or **historical**. Source-derived arithmetic can prove an impossibility such as a harvest window falling outside the horizon, but it cannot prove that a dispatcher path succeeds.

## 3. Trace the entire end-to-end operational loop for the logistics driver

Classify a stage as **fully functional** only when all applicable gates pass:

- **Exposed** — exactly one registry entry; correct phase/domain; provider-visible; exported schema admits every handler action, argument, alias and required alternative; no placeholder or shadow registration.
- **Reachable** — `availableToolsForState`, active-domain/opening-state prerequisites, phase locks, capacity, inventory, cash, certifications and enabling tools let a correct agent arrive without hidden state or caller-forged values.
- **Executed** — dispatcher validation, normalization and idempotency route to the real handler; synchronous actions mutate state; work orders bind qualified resources or queue with an actionable activation path; scheduler/Night systems actually run.
- **Effective** — the intended production, quality, risk, compliance or economic variable changes; dependent reads and settlement consume persisted truth rather than caller labels; every sale outlet enforces the same gates.
- **Observable and recoverable** — observations, status tools, alerts, deadlines and opportunities disclose state, prerequisites and the next enabling tool; rejection codes are specific and non-destructive; retry and recovery paths work.
- **Settled and durable** — cash, receivables, inventory and NAV post once; invariants and snapshots survive the next tick, phase and year boundary; scoring includes the relevant assets and liabilities.
- **Repeatable and economical** — a second cycle or equivalent season path works, guard paths fail safely, and a fixed-seed 365-day run can reach terminal state without harness faults. Report technical support and economic viability separately; neither generic reference profitability nor one seed establishes entity profitability.

For each stage record the public tool/action and exact schema, registration and availability predicate, handler, engine mutation, scheduler/Night caller, persisted state and invariants, observation/alert, ledger/NAV settlement, exact source symbol, and evidence class. A helper, constant, state field or notice without a live caller is not an implemented loop.

Walk every one of these logistics-driver-specific stages and decide whether the described reality is actually present, reachable and consequential:

1. **Identity, role string and how the agent hires it.** Verify the role string is exactly `logistics`, that `hireWorker`/`hireMarketCandidate` create a `WorkerState` with the `logistics` wage band of 1700–3000¢/hr, and that `workerAvailable` sees the new driver. Check the band is distinct from field/machinery/livestock, that wage validation blocks a caller rate outside it, and that this hired driver is a worker, not a CONTRACTOR haul service entry.

2. **Best and worst assignment and working conditions.** Best assignments are legal loads inside distance and weight limits with a rested driver; worst are a sub-skill driver, an out-of-exemption haul beyond 150 miles without a CDL, an overloaded truck, or a frost-season axle violation. Verify each gate is enforced at haul binding by `cdlGateForHaul` and rejects specifically, and that queue wait and fuel reserve are visible before the agent commits a load.

3. **Skills, certifications and training.** Verify `workerSkillFactor` and skill ≥0.5 gate haul assignment, that `trainWorker` can raise a driver to the threshold, and that `attemptCertification`/`CERT_EXAM_IDS` can grant a real CDL persisted on `WorkerState`. Check `FARM_CDL_EXEMPT_MILES = 150` is applied to distance so an exemption is valid only inside the radius, and that a caller cannot forge CDL status.

4. **Scheduling, capacity, queue wait and fuel.** Verify `capacityResourcesForState` budgets driver hours, that `updateWorkerDay` accrues fatigue and that elevator queue wait consumes real time rather than being a notice. Check the 5 L fuel reserve is a real constraint that can strand a load, and that night recovery through `runNightDomainPasses` persists. Verify a multi-stop day cannot silently exceed the driver's shift.

5. **Task assignment and review/delegation authority.** Verify haul work orders bind through `TASK_KIND_SPECS` and `delegateWorkOrder`, and that `verifyTask` routes the load/delivery under owner or foreman review where allowed. Check that a rejected haul rolls back inventory and does not consume fuel or queue time, and that hauling owned by the farm is not misrouted into the CONTRACTOR channel.

6. **Payroll, morale and retention.** Verify `settleWorkerPay` pays the `logistics` band once, with overtime where applicable, and that `payrollPenaltyCents` and `workersCompPremiumCents` apply. Check `moraleBand`/`resignationRisk` are live and that no-show or quit on a haul day leaves the load recoverable. Verify per-diem is genuinely not simulated rather than a hidden cost, and `postLedgerEntry` posts wages once.

7. **Safety, PPE and health.** Verify `rollInjury` can injure the driver and `workerAvailable` gates out injured drivers. Check that the 25-short-ton payload, 15,000 lb frost axle limit (Feb–Apr) and 80,000 lb GVW are enforced in the load path as safety/compliance gates, not merely displayed, and that a violation rejects the haul with a specific code rather than crashing or minting freight revenue.

8. **Performance, coaching and autonomy.** Verify `workerPerformanceTier`, `coachWorker` and `warnWorker` persist driver performance and that performance feeds `workerSkillFactor` or `taskReviewScore`. Check `setAutonomyPolicy` governs review of delegated hauls, that late deliveries affect performance, and that a failed review is recoverable.

9. **Driver duties and interactions with crops, bins, machines and stakeholders.** Verify haul work reaches real state: grain moves from bin/field inventory to the buyer, freight and shrink are settled through the sale path, elevator queue wait delays the receivable, and the fuel reserve debit persists. Check `buildObservation` reports driver skill, CDL/exemption status, hours, fuel, load weight, queue wait and the next enabling tool, so the agent can see exactly why a haul was blocked.

10. **Failure modes: no-show, injury, quit, failed review, gate rejection.** Verify `noShowProbFor`, `rollInjury` and `resignationRisk` remove availability and that loads stay queued or reassignable. Check that a CDL failure, overloaded truck, frost axle breach, empty fuel reserve, queue timeout and failed review each reject specifically without losing inventory or minting cash, and that none crash the harness.

11. **Observation, status and the next enabling tool.** Verify `buildObservation`/`runTick` disclose logistics-driver role, skill, CDL/exemption, wage, fatigue, hours, fuel, load status, queue position and blocked hauls, and that the tool surfaces the next enabling action (certify, reduce load, refuel, reassign, wait out queue). Check alerts name the exact gate that closed and that no hidden state is required to recover.

12. **Economics, profit, invariants and repeatability.** Reconcile a fixed-seed 365-day season through logistics wages at `logistics` band rates, freight, fuel, payroll penalties and workers comp against grain actually delivered and settled. Repeat a second season to prove skill, CDL, fuel and compliance state persist, and prove guard paths fail safely. Report technical support and economic viability separately; do not infer driver profitability from the scripted reference or one seed, and keep hired-haul economics separate from CONTRACTOR hauling.

## 4. Verify reality against intent in the codebase

Re-derive reality from current code. Start at `TOOL_REGISTRY`, follow `providerVisibleTools`/`exportToolSchemas`, `availableToolsForState`, `validateToolArgs`/`normalizeToolArgKeys`, and `invokeTool`, then trace handler → engine mutation → scheduler/Night → observation → ledger/scoring → invariants. Search for callers of every named helper. Check success and rejection/rollback paths, duplicate registrations, schema parity, caller-controlled economics, units and integer quantities, ID uniqueness, phase/horizon boundaries, and persistence across a tick.

Specifically verify:

- `src/farmbench/engine/labor.ts#WorkerState`, `src/farmbench/engine/labor.ts#workerAvailable`, `src/farmbench/engine/labor.ts#updateWorkerDay`, `src/farmbench/engine/labor.ts#settleWorkerPay`, `src/farmbench/engine/labor-system.ts#createLaborSystem`, `src/farmbench/engine/labor-system.ts#runNightDomainPasses`, `src/farmbench/engine/labor-system.ts#rollInjury` — that driver creation, fatigue, injury and pay are real.
- `src/farmbench/engine/scheduler/index.ts#operatorQualifiedForOperation`, `src/farmbench/engine/scheduler/capacity.ts#capacityResourcesForState`, `src/farmbench/engine/workforce.ts#workerSkillFactor`, `src/farmbench/engine/workforce.ts#CERT_EXAM_IDS`, `src/farmbench/engine/workforce.ts#attemptCertification`, `src/farmbench/engine/labour-management.ts#hireWorker`, `src/farmbench/engine/labour-management.ts#hireMarketCandidate`, `src/farmbench/engine/labour-management.ts#trainWorker` — that the skill/CDL/exemption haul gate (`cdlGateForHaul`, `FARM_CDL_EXEMPT_MILES`) is enforced and distinct from contractor hauling.
- `src/farmbench/engine/task-assignments.ts#TASK_KIND_SPECS`, `src/farmbench/engine/task-assignments.ts#noShowProbFor`, `src/farmbench/engine/delegation.ts#delegateWorkOrder`, `src/farmbench/engine/delegation.ts#verifyTask` — that haul work binds, rolls back and is reviewed.
- `src/farmbench/engine/crew-morale.ts#moraleBand`, `src/farmbench/engine/crew-morale.ts#resignationRisk`, `src/farmbench/engine/worker-performance.ts#workerPerformanceTier`, `src/farmbench/engine/worker-performance.ts#coachWorker`, `src/farmbench/engine/worker-performance.ts#warnWorker`, `src/farmbench/engine/worker-performance.ts#setAutonomyPolicy`, `src/farmbench/engine/labour-management.ts#payrollPenaltyCents`, `src/farmbench/engine/labour-management.ts#workersCompPremiumCents` — that retention, performance and payroll are live.
- `src/farmbench/tools/registry/labor.ts#laborToolEntries`, `src/farmbench/tools/registry/labor-payroll.ts#laborPayrollToolEntries`, `src/farmbench/tools/registry/labor-performance.ts#laborPerformanceToolEntries`, `src/farmbench/tools/registry/workforce.ts#workforceToolEntries` — that hire, payroll, performance and workforce tools are exposed once with complete schemas.
- `src/farmbench/engine/tick.ts#runTick`, `src/farmbench/engine/observe.ts#buildObservation`, `src/farmbench/engine/ledger.ts#postLedgerEntry`, `src/farmbench/engine/scoring.ts#scoreFarmRun`, `src/farmbench/engine/state/invariants.ts#assertStateInvariants` — that driver state, freight and NAV survive the tick and year boundary.

## 5. Scope guardrails

Keep scope focused on the logistics driver and the systems that make hired hauling work. Audit bins, grain, elevators, fuel and roads only where a driver action directly depends on them (a load, a compliance gate, a queue, a fuel reserve). **Hired logistics driving is strictly distinct from CONTRACTOR hauling; do not merge their economics or gates. Workers are treated strictly as working capacity: they turn up for work on time and disappear at the end of the day. There is no home life, housing, family, off-duty time or off-farm simulation, and per-diem is explicitly not simulated.** If a mechanic is documented but advisory-only or unwired, finding and documenting that gap is the point of the audit, not a failure of the prompt.

## 6. Deliverables

Use one overall verdict: **Fully functional**, **Partially functional**, **Not functional**, or **Not verifiable**. Give separate technical-support and economic results. A source-only audit may establish a defect or an impossibility, but must not claim runtime success.

Write results to `prompt_results/entity-readiness/workers/logistics-driver/` under `prompt_results/`, never to an earlier audit folder. Include a `README.md` index, one document per section-3 stage, `findings-and-fixes.md`, and `verification.md`. Each stage needs an evidence matrix and the complete trace above. Rank findings as Critical (core-loop blocker, state corruption, harness crash or money mint), High (advertised capability dead, materially misleading, economically exploitable or major compliance gap), Medium (partial mechanic, hidden state or material agent friction), or Low (localized schema/document/helper drift). Every finding needs an exact file/symbol fix and a proposed positive and negative regression scenario. Do not modify source, tests, catalogs, configuration or `lat.md/` during the audit.

## Current implementation notes (post-remediation)

New/renamed symbols: `src/farmbench/engine/delegation.ts#FOREMAN_CRITICAL_OVERRIDE_MIN_SCORE`, `src/farmbench/engine/workforce.ts#MAX_SPEND_AUTHORITY_CENTS`, `src/farmbench/engine/reputation.ts#regulatorStandingView`, `src/farmbench/engine/work-windows.ts#workWindowGateForOrder`.
Changed files: `src/farmbench/engine/workforce.ts`, `src/farmbench/engine/delegation.ts`, `src/farmbench/engine/reputation.ts`, `src/farmbench/engine/labor-system.ts`, `src/farmbench/engine/work-windows.ts`, `src/farmbench/engine/scheduler/capacity.ts`, `src/farmbench/engine/community.ts`.
Resolved in current source (do not re-report as open):
- Audit now-fixed items hold: per-role wage bands, the overtime multiplier, `orderHours = 0` at Night, named-lessor standing in NAV, supplier/buyer standing, and certification gates.
- FOR-01 is refined by `FOREMAN_CRITICAL_OVERRIDE_MIN_SCORE`: a high-scoring foreman can override a failed critical review instead of owner-only.
- `MAX_SPEND_AUTHORITY_CENTS` bounds delegated spend and `regulatorStandingView` publishes standing on the observation path.
Remaining caveat: flower-cutting-crew F-01..F-06 and the food-bank findings were still OPEN in the matching audits; re-verify before closing. No runtime probe was performed.
