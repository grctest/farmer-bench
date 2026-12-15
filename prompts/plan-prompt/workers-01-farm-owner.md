# Prompt: The farm owner (FarmBench individual-entity audit)

You are auditing FarmBench for agentic readiness under **one narrow entity: the `W-owner` farm-owner stakeholder and role string `owner`**. Verify the owner's operational identity, unpriced labor, daily work-hour limits, fatigue, delegation authority, and interactions with hired workers. The owner is a working resource, not a household or life-simulation character; worker injuries and temporary illnesses remain staffing constraints.

## 1. Read the design docs first, and only these

Read all non-test Markdown files directly under `lat.md/` (exclude `lat.md/tests/**` and `lat.md/.cache/**`), plus root `README.md` and `CHANGELOG.md`. Treat `lat.md/tool-catalog.md`, `lat.md/tool-plumbing.md` and `lat.md/tools.md` as the current implementation map (`agent-readiness.md`, `remediation-state.md`, `code-quality-improvements.md` and `navigation.md` are absent from this checkout); do not read `plans/` or `deferred/` to establish current status.

Focus especially on:

- `lat.md/machinery-labor.md` — worker roles, wage bands, shift length, overtime, fatigue, morale, availability and the owner's unpriced labour.
- `lat.md/scheduler.md`, `lat.md/simulation.md` — work-order binding, `fatigueCapacityMultiplier`, `slipForOperator`, `operatorQualifiedForOperation` and the day/night phase clock.
- `lat.md/core-primitives.md`, `lat.md/state-model.md`, `lat.md/invariants.md` — `WorkerState`, `WorkerSeamState`, `ORG_OWNER_ID` and the persistence of owner state across a tick.
- `lat.md/finance.md`, `lat.md/finance-night.md`, `lat.md/scoring.md` — owner labour at zero cost, off-farm income, ledger posting and NAV.
- `lat.md/compliance-trade.md`, `lat.md/community-welfare.md` — owner work limits, workload, and hired-worker availability.
- `lat.md/tool-catalog.md`, `lat.md/tool-domains.md`, `lat.md/tool-plumbing.md`, `lat.md/tools.md` — the exposed labour/delegation tools, their schemas and fallbacks.
- `lat.md/catalog-domains.md`, `lat.md/glossary.md` — role strings, specialties and the distinction between owner, hired worker and contractor.

From these documents first, understand how the world, the four-phase/365-day phase clock, work orders and the public tool surface are supposed to work, and what a complete owner-day is supposed to be able to do.

## 2. Adopt the persona

Adopt the perspective of an AI agent playing a full 365-day season with the owner as an operational worker and supervisor. Choose and record a fixed seed, ruleset, opening scenario, and horizon. Assess daily work limits, fatigue, hiring, and delegation; treat worker injury and illness as reasons to reassign work, not as owner-life events. Do not model household costs, owner injury or illness, retirement, succession, or death.

Work source-first. Form current findings before consulting any `agent-readiness*/`, `code-quality*/`, sales or environmental audit. Prior reports may preserve finding IDs and suggest probes, but they cannot establish current status. Use `lat locate` or direct reads if semantic search is unavailable. Do not run `bun test`, the full check chain, or a live model provider. Record the seed, ruleset, opening scenario and horizon for any evidence used. A minimal fixed-seed public-dispatcher probe is optional only with explicit operator authorization; otherwise mark runtime behavior as not re-probed. Committed artifacts are dated evidence, not proof that today's source still behaves identically.

Label every material claim **source-verified**, **committed-artifact**, **runtime-probed**, or **historical**. Source-derived arithmetic can prove an impossibility such as a harvest window falling outside the horizon, but it cannot prove that a dispatcher path succeeds.

## 3. Trace the entire end-to-end operational loop for the farm owner

Classify a stage as **fully functional** only when all applicable gates pass:

- **Exposed** — exactly one registry entry; correct phase/domain; provider-visible; exported schema admits every handler action, argument, alias and required alternative; no placeholder or shadow registration.
- **Reachable** — `availableToolsForState`, active-domain/opening-state prerequisites, phase locks, capacity, inventory, cash, certifications and enabling tools let a correct agent arrive without hidden state or caller-forged values.
- **Executed** — dispatcher validation, normalization and idempotency route to the real handler; synchronous actions mutate state; work orders bind qualified resources or queue with an actionable activation path; scheduler/Night systems actually run.
- **Effective** — the intended production, quality, risk, compliance or economic variable changes; dependent reads and settlement consume persisted truth rather than caller labels; every sale outlet enforces the same gates.
- **Observable and recoverable** — observations, status tools, alerts, deadlines and opportunities disclose state, prerequisites and the next enabling tool; rejection codes are specific and non-destructive; retry and recovery paths work.
- **Settled and durable** — cash, receivables, inventory and NAV post once; invariants and snapshots survive the next tick, phase and year boundary; scoring includes the relevant assets and liabilities.
- **Repeatable and economical** — a second cycle or equivalent season path works, guard paths fail safely, and a fixed-seed 365-day run can reach terminal state without harness faults. Report technical support and economic viability separately; neither generic reference profitability nor one seed establishes entity profitability.

For each stage record the public tool/action and exact schema, registration and availability predicate, handler, engine mutation, scheduler/Night caller, persisted state and invariants, observation/alert, ledger/NAV settlement, exact source symbol, and evidence class. A helper, constant, state field or notice without a live caller is not an implemented loop.

Walk every one of these farm-owner-specific stages and decide whether the described reality is actually present, reachable and consequential:

1. **Identity, role string and how the agent inhabits it.** Verify the owner is `W-owner`, that `ORG_OWNER_ID` is the stable root of `orgChart`, that the role string is exactly `owner`, and that the opening state contains the owner and **no hired worker** (labour `undefined` on owner-only farms). Check how the owner is represented (owner hours and fatigue live in `extendedSystems.wellbeing`; a persisted `W-owner` `WorkerState` is rejected by `assertOrgHierarchy`), whether `workerAvailable` governs it at all, and that no hire/promote/dismiss path can create a second owner or remove the first. Check that owner labour is unpriced at `OWNER_LABOR_COST_CENTS_PER_HOUR = 0` everywhere and that `settleWorkerPay` never posts a wage expense for it.

2. **Best and worst assignment and working conditions.** The best owner assignments are high-judgment supervision, scouting, verification and light direct work inside the 12-hour cap; the worst are repetitive field hours that crowd out `OWNER_SPAN_OF_CONTROL` duties or force `owner_operator` overtime. Verify the `owner_operator` band pays 1.5× above its hourly rate, that hours are capped at 12 h/day and that a state with zero hired workers still exposes meaningful owner work. Check that `workerSkillFactor` for the owner and `operatorQualifiedForOperation` reflect the certification exemption (the owner may drive/spray without hired certs) while `updateWorkerDay` still accrues fatigue.

3. **Skills, certifications and training exemption.** The owner is explicitly exempt from hired certification gates (sprayer/wps/CDL requirements applied to hired operators) but must still be a qualified operator for scheduler binding. Verify the exemption is a real branch in `operatorQualifiedForOperation` and the scheduler, not a caller-supplied boolean, and that `attemptCertification`/`CERT_EXAM_IDS` and `trainWorker` do not create phantom certs for the owner. Check that the exemption does not leak to hired workers and that the owner cannot be fired or promoted to another role string.

4. **Scheduling, capacity, fatigue and the 12-hour cap.** `fatigueCapacityMultiplier` must change scheduled capacity in `capacityResourcesForState`, `slipForOperator` must feed dispatch slip risk, and `updateWorkerDay` must accrue owner fatigue with the same nightly recovery as hired workers. Verify the 12 h/day cap is enforced by the scheduler and that pushing beyond it produces an overtime band, not silent extra hours. Check that fatigue changes the owner's effective capacity or availability through `workerAvailable` and that the night pass in `runNightDomainPasses` persists the owner's day-end state.

5. **Task assignment, supervision and span of control.** Owner supervision is never assignable to another worker; `OWNER_SPAN_OF_CONTROL = 10` must bound direct reports in `orgChart`. Verify `delegateWorkOrder`/`verifyTask` credit owner review without reassigning the owner's supervisory authority, that `FOREMAN_SPAN_OF_CONTROL` is strictly smaller, and that a full span blocks further delegation with a specific rejection code rather than silently adding a report.

6. **Payroll and unpriced labour.** `settleWorkerPay` must skip the owner and post no cash wage, while hired-worker wages settle once. Verify owner hours and overtime remain visible without minting a wage expense, and that an owner-only farm can balance its books.

7. **Worker safety and illness.** Verify worker injuries and seeded temporary illnesses make affected hands unavailable, preserve queued work, and allow reassignment to another qualified worker. Confirm PPE and safety checks affect worker risk and that recovery restores availability.

8. **Performance, autonomy and supervision.** The owner is the root reviewer; `setAutonomyPolicy`, `workerPerformanceTier`, `coachWorker` and `warnWorker` apply to hired staff. Verify that delegating review authority to a foreman does not transfer the owner's root role, and that worker performance and fatigue affect assignments through persisted state.

9. **Owner duties and interactions with farm systems.** Verify that owner actions reach real engines: crop work orders bind through the scheduler, herd chores reach livestock systems, and machine configuration uses the scheduler's qualification rules. Check that observations report owner workload and hours alongside worker availability and actionable reassignment paths.

10. **Capacity and gate rejection.** Verify that the owner's daily work-hour limit and fatigue gates do not silently overbook work, and that unavailable hired workers cannot take assignments. Queued work should retain a safe retry or reassignment path.

11. **Observation and recovery.** Verify that `buildObservation` and status tools disclose owner hours, workload, span usage, worker availability, and the next useful action. Check that illness notices and assignment rejections identify a recoverable path without requiring hidden state.

12. **Economics, invariants and repeatability.** Reconcile a fixed-seed owner-only season's unpriced labor, then compare with hired-worker payroll and delegated work. Verify workload limits and worker-absence state survive ticks and the year boundary, and that `assertStateInvariants` holds. Report technical support and economic viability separately; do not infer profitability from one seed.

## 4. Verify reality against intent in the codebase

Re-derive reality from current code. Start at `TOOL_REGISTRY`, follow `providerVisibleTools`/`exportToolSchemas`, `availableToolsForState`, `validateToolArgs`/`normalizeToolArgKeys`, and `invokeTool`, then trace handler → engine mutation → scheduler/Night → observation → ledger/scoring → invariants. Search for callers of every named helper. Check success and rejection/rollback paths, duplicate registrations, schema parity, caller-controlled economics, units and integer quantities, ID uniqueness, phase/horizon boundaries, and persistence across a tick.

Specifically verify:

- `src/farmbench/engine/delegation.ts#ORG_OWNER_ID`, `src/farmbench/engine/delegation.ts#OWNER_SPAN_OF_CONTROL`, `src/farmbench/engine/delegation.ts#orgChart`, `src/farmbench/engine/delegation.ts#verifyTask`, `src/farmbench/engine/delegation.ts#delegateWorkOrder` — that the owner is the non-replaceable root, that supervision is never assignable, and that span is enforced.
- `src/farmbench/engine/labor.ts#WorkerState`, `src/farmbench/engine/labor.ts#workerAvailable`, `src/farmbench/engine/labor.ts#updateWorkerDay`, `src/farmbench/engine/labor.ts#settleWorkerPay`, `src/farmbench/engine/labor.ts#OWNER_LABOR_COST_CENTS_PER_HOUR` — that the owner is a live but unpriced worker, that fatigue accrues, and that no wage is posted.
- `src/farmbench/engine/labor-system.ts#createLaborSystem`, `src/farmbench/engine/labor-system.ts#runNightDomainPasses`, `src/farmbench/engine/labor-system.ts#rollInjury`, and `src/farmbench/engine/labor-system.ts#rollWorkerIllness` — that worker state and absence recovery reach persisted state at Night.
- `src/farmbench/engine/labor.ts#workerAvailable`, `src/farmbench/engine/delegation.ts#delegateWorkOrder`, `src/farmbench/engine/scheduler/index.ts#operatorQualifiedForOperation`, and `src/farmbench/engine/scheduler/capacity.ts#capacityResourcesForState` — that worker availability and qualifications govern assignments.
- `src/farmbench/tools/registry/labor.ts#laborToolEntries`, `src/farmbench/tools/registry/labor-payroll.ts#laborPayrollToolEntries`, `src/farmbench/tools/registry/delegation.ts#delegationToolEntries` — that the owner/delegation tools are exposed once with schemas admitting every action and that payroll skips the owner.
- `src/farmbench/engine/tick.ts#runTick`, `src/farmbench/engine/observe.ts#buildObservation`, `src/farmbench/engine/ledger.ts#postLedgerEntry`, `src/farmbench/engine/scoring.ts#scoreFarmRun`, and `src/farmbench/engine/state/invariants.ts#assertStateInvariants` — that owner workload, unpriced labor, worker payroll, and absence state remain consistent across ticks and year boundaries.

## 5. Scope guardrails

Keep scope focused on the farm owner as an operational worker and supervisor. Audit other workers only where hiring, qualification, fatigue, injury, illness, or reassignment affects farm work. Owner household life, personal health events, retirement, succession, and death are out of scope. If a mechanic is documented but advisory-only or unwired, identify that gap rather than assuming it works.

## 6. Deliverables

Use one overall verdict: **Fully functional**, **Partially functional**, **Not functional**, or **Not verifiable**. Give separate technical-support and economic results. A source-only audit may establish a defect or an impossibility, but must not claim runtime success.

Write results to `prompt_results/entity-readiness/workers/farm-owner/` under `prompt_results/`, never to an earlier audit folder. Include a `README.md` index, one document per section-3 stage, `findings-and-fixes.md`, and `verification.md`. Each stage needs an evidence matrix and the complete trace above. Rank findings as Critical (core-loop blocker, state corruption, harness crash or money mint), High (advertised capability dead, materially misleading, economically exploitable or major compliance gap), Medium (partial mechanic, hidden state or material agent friction), or Low (localized schema/document/helper drift). Every finding needs an exact file/symbol fix and a proposed positive and negative regression scenario. Do not modify source, tests, catalogs, configuration or `lat.md/` during the audit.

## Current implementation notes (post-remediation)

New/renamed symbols: `src/farmbench/engine/workforce.ts#MAX_SPEND_AUTHORITY_CENTS`, `src/farmbench/engine/reputation.ts#regulatorStandingView`, `src/farmbench/engine/work-windows.ts#workWindowGateForOrder`, `src/farmbench/engine/delegation.ts#FOREMAN_CRITICAL_OVERRIDE_MIN_SCORE`.
Changed files: `src/farmbench/engine/workforce.ts`, `src/farmbench/engine/delegation.ts`, `src/farmbench/engine/reputation.ts`, `src/farmbench/engine/labor-system.ts`, `src/farmbench/engine/work-windows.ts`, `src/farmbench/engine/scheduler/capacity.ts`, `src/farmbench/engine/community.ts`.
Resolved in current source (do not re-report as open):
- Audit now-fixed items hold: per-role wage bands, the overtime multiplier, `orderHours = 0` at Night, named-lessor standing in NAV, supplier/buyer standing, and certification gates.
- `fatigueCapacityMultiplier` is the live owner capacity authority (`ownerCapacityMultiplier` no longer exists).
- `MAX_SPEND_AUTHORITY_CENTS` bounds delegated spend and `regulatorStandingView` publishes standing on the observation path.
Remaining caveat: OWN-01..OWN-06 (owner is not a persisted `WorkerState`, Night owner hours, hire-cap conflation, neutral owner skill factor, split daily caps, caller-side no-wage guarantee) were still OPEN in the matching audit; the stale `ownerCapacityMultiplier` citation is fixed here to `fatigueCapacityMultiplier`.
