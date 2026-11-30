# Prompt: The farm owner (FarmBench individual-entity audit)

You are auditing FarmBench for agentic readiness under **one narrow entity: the `W-owner` "Farm owner" stakeholder and role string `owner`**. This is not a whole-farm business plan, a generic labour audit, a succession story, or a hired-hand roster. The question is whether this **one worker/stakeholder** is simulated end to end: the catalog identity and `ORG_OWNER_ID`, how the agent inhabits the owner role at game start, the unpriced `OWNER_LABOR_COST_CENTS_PER_HOUR = 0` band, the 12-hour day and 1.5× overtime `owner_operator` band, the owner-only farm where labour is `undefined`, the `OWNER_WORK_OUTCOME` retired/deceased terminal states, the injury and illness gates through `isOwnerUnavailable` with `OWNER_RECOVERY_DAYS`/`OWNER_IMMOBILE_DAYS`, `ownerCapacityMultiplier` and `slipForOperator`, the explicit exemption from hired certification gates that is *not* an exemption from fatigue or injury, the impossibility of firing or promoting the owner, the `OWNER_SPAN_OF_CONTROL = 10`, and the way an injury can block off-farm income. Everything about the owner that a benchmark farmer would need to reason about is in scope; everything that is not the owner is out of scope except where an owner action directly depends on it.

## 1. Read the design docs first, and only these

Read all non-test Markdown files directly under `lat.md/` (exclude `lat.md/tests/**` and `lat.md/.cache/**`), plus root `README.md` and `CHANGELOG.md`. Treat `lat.md/agent-readiness.md`, `lat.md/remediation-state.md`, `lat.md/code-quality-improvements.md`, `lat.md/tool-catalog.md`, `lat.md/tool-plumbing.md`, `lat.md/tools.md`, and `lat.md/navigation.md` as the current implementation map; do not read `plans/` or `deferred/` to establish current status.

Focus especially on:

- `lat.md/machinery-labor.md` — worker roles, wage bands, shift length, overtime, fatigue, morale, availability and the owner's unpriced labour.
- `lat.md/scheduler.md`, `lat.md/simulation.md` — work-order binding, `ownerCapacityMultiplier`, `slipForOperator`, `operatorQualifiedForOperation` and the day/night phase clock.
- `lat.md/core-primitives.md`, `lat.md/state-model.md`, `lat.md/invariants.md` — `WorkerState`, `WorkerWorkOutcome`, `ORG_OWNER_ID` and the persistence of owner state across a tick.
- `lat.md/finance.md`, `lat.md/finance-night.md`, `lat.md/scoring.md` — owner labour at zero cost, off-farm income, ledger posting and NAV.
- `lat.md/compliance-trade.md`, `lat.md/community-welfare.md` — owner certification exemption, wellbeing, injury recovery and blocked off-farm income.
- `lat.md/tool-catalog.md`, `lat.md/tool-domains.md`, `lat.md/tool-plumbing.md`, `lat.md/tools.md` — the exposed labour/delegation tools, their schemas and fallbacks.
- `lat.md/catalog-domains.md`, `lat.md/glossary.md` — role strings, specialties and the distinction between owner, hired worker and contractor.

From these documents first, understand how the world, the four-phase/365-day phase clock, work orders and the public tool surface are supposed to work, and what a complete owner-day is supposed to be able to do.

## 2. Adopt the persona

Adopt the perspective of an AI agent playing a full 365-day season where **the only worker at start is the owner** and every action is attributed to `W-owner`. The agent must decide when to work in the owner_operator band, when to hire because a 12-hour cap or an injury makes owner capacity insufficient, and how owner supervision (never assignable to another worker) interacts with `OWNER_SPAN_OF_CONTROL` and delegated work. It must treat the owner as exempt from hired certification gates but still subject to `updateWorkerDay` fatigue, `workerAvailable` gating and `rollInjury`, and must recognize `retired`/`deceased` as terminal `OwnerWorkOutcome` states rather than recoverable absences. It does not run a household, depend on family labour, or simulate a commute; owner capacity is a daily working resource that arrives on time and is removed at day end.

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

1. **Identity, role string and how the agent inhabits it.** Verify the owner is `W-owner`, that `ORG_OWNER_ID` is the stable root of `orgChart`, that the role string is exactly `owner`, and that the opening state contains the owner and **no hired worker** (labour `undefined` on owner-only farms). Check that the owner is present in `WorkerState` with the owner band, that `workerAvailable` treats it as a live resource, and that no hire/promote/dismiss path can create a second owner or remove the first. Check that owner labour is unpriced at `OWNER_LABOR_COST_CENTS_PER_HOUR = 0` everywhere and that `settleWorkerPay` never posts a wage expense for it.

2. **Best and worst assignment and working conditions.** The best owner assignments are high-judgment supervision, scouting, verification and light direct work inside the 12-hour cap; the worst are repetitive field hours that crowd out `OWNER_SPAN_OF_CONTROL` duties or force `owner_operator` overtime. Verify the `owner_operator` band pays 1.5× above its hourly rate, that hours are capped at 12 h/day and that a state with zero hired workers still exposes meaningful owner work. Check that `workerSkillFactor` for the owner and `operatorQualifiedForOperation` reflect the certification exemption (the owner may drive/spray without hired certs) while `updateWorkerDay` still accrues fatigue.

3. **Skills, certifications and training exemption.** The owner is explicitly exempt from hired certification gates (sprayer/wps/CDL requirements applied to hired operators) but must still be a qualified operator for scheduler binding. Verify the exemption is a real branch in `operatorQualifiedForOperation` and the scheduler, not a caller-supplied boolean, and that `attemptCertification`/`CERT_EXAM_IDS` and `trainWorker` do not create phantom certs for the owner. Check that the exemption does not leak to hired workers and that the owner cannot be fired or promoted to another role string.

4. **Scheduling, capacity, fatigue and the 12-hour cap.** `ownerCapacityMultiplier` and `slipForOperator` must change scheduled capacity in `capacityResourcesForState`, and `updateWorkerDay` must accrue owner fatigue with the same nightly recovery as hired workers. Verify the 12 h/day cap is enforced by the scheduler and that pushing beyond it produces an overtime band, not silent extra hours. Check that fatigue changes the owner's effective capacity or availability through `workerAvailable` and that the night pass in `runNightDomainPasses` persists the owner's day-end state.

5. **Task assignment, supervision and span of control.** Owner supervision is never assignable to another worker; `OWNER_SPAN_OF_CONTROL = 10` must bound direct reports in `orgChart`. Verify `delegateWorkOrder`/`verifyTask` credit owner review without reassigning the owner's supervisory authority, that `FOREMAN_SPAN_OF_CONTROL` is strictly smaller, and that a full span blocks further delegation with a specific rejection code rather than silently adding a report.

6. **Payroll, unpriced labour and off-farm income.** `settleWorkerPay` must skip the owner and post no cash wage, while `owner_operator` overtime is economically visible without minting money. Check that off-farm income exists as a real settlement line that an owner injury can block, that `postLedgerEntry` posts it once, and that owner labour never appears as a cash outflow in `scoreFarmRun` or NAV. Verify an owner-only farm can still balance its books.

7. **Safety, PPE, injury and illness.** `rollInjury` must be able to injure the owner and `isOwnerUnavailable` must gate the owner out of work during `OWNER_RECOVERY_DAYS`/`OWNER_IMMOBILE_DAYS`. Verify that injury reduces capacity through `ownerCapacityMultiplier`, forces a hire or queue rather than a silent no-op, and that fatigue interacts with injury risk rather than being decorative. Check that PPE/health notices are matched by real gating in `workerAvailable` and the scheduler.

8. **Performance, autonomy and self-supervision.** The owner is the root reviewer; `setAutonomyPolicy`, `workerPerformanceTier`, `coachWorker` and `warnWorker` apply to hired staff, not to the owner, and the owner cannot be coached or warned out of the role. Verify that delegating review authority to a foreman (with `autoVerify` and `taskReviewScore`) does not make the owner assignable, and that owner performance influences capacity only through fatigue/injury channels.

9. **Owner duties and interactions with crops, herds, machines and stakeholders.** Verify that owner actions reach real engines: crop work orders bound through the scheduler, herd chores through livestock systems, machine configuration through `operatorQualifiedForOperation`, and buyer/stakeholder interactions through the delegation and marketing tools. Check that `buildObservation` reports owner availability, fatigue, hours used and the next enabling tool, so a blocked owner day produces an actionable state rather than a dead end.

10. **Failure modes: unavailability, retirement, death and gate rejection.** `OwnerWorkOutcome` `retired`/`deceased` must be terminal states; injury/illness must be temporary through `isOwnerUnavailable` with recovery/immobile day counts. Verify that work orders blocked by owner unavailability stay queued with a retry path, that a 12-hour cap or fatigue gate rejects rather than silently truncates, and that an owner-only farm with an unavailable owner fails closed without harness crash or cash mint.

11. **Observation, status and the next enabling tool.** Verify that `buildObservation`/`runTick` disclose owner capacity, hours, fatigue, injury status, span usage and blocked work, and that the owning tool surfaces the next enabling action (hire a worker, wait out recovery, reduce hours). Check that alerts are specific about which gate closed and that no hidden state is required to recover.

12. **Economics, profit, invariants and repeatability.** Reconcile a fixed-seed 365-day owner-only year through unpriced labour, owner_operator overtime, off-farm income blocked by injury, and the ledger/NAV, then repeat with hired workers to show owner supervision and `OWNER_SPAN_OF_CONTROL` are durable. Prove guard paths fail safely (fatigue cap, injury, full span, retired outcome) and that `assertStateInvariants` holds across a tick and the year boundary. Report technical support and economic viability separately; do not infer owner profitability from the scripted reference or one seed.

## 4. Verify reality against intent in the codebase

Re-derive reality from current code. Start at `TOOL_REGISTRY`, follow `providerVisibleTools`/`exportToolSchemas`, `availableToolsForState`, `validateToolArgs`/`normalizeToolArgKeys`, and `invokeTool`, then trace handler → engine mutation → scheduler/Night → observation → ledger/scoring → invariants. Search for callers of every named helper. Check success and rejection/rollback paths, duplicate registrations, schema parity, caller-controlled economics, units and integer quantities, ID uniqueness, phase/horizon boundaries, and persistence across a tick.

Specifically verify:

- `src/farmbench/engine/delegation.ts#ORG_OWNER_ID`, `src/farmbench/engine/delegation.ts#OWNER_SPAN_OF_CONTROL`, `src/farmbench/engine/delegation.ts#orgChart`, `src/farmbench/engine/delegation.ts#verifyTask`, `src/farmbench/engine/delegation.ts#delegateWorkOrder` — that the owner is the non-replaceable root, that supervision is never assignable, and that span is enforced.
- `src/farmbench/engine/labor.ts#WorkerState`, `src/farmbench/engine/labor.ts#workerAvailable`, `src/farmbench/engine/labor.ts#updateWorkerDay`, `src/farmbench/engine/labor.ts#settleWorkerPay`, `src/farmbench/engine/labor.ts#OWNER_LABOR_COST_CENTS_PER_HOUR` — that the owner is a live but unpriced worker, that fatigue accrues, and that no wage is posted.
- `src/farmbench/engine/labor-system.ts#createLaborSystem`, `src/farmbench/engine/labor-system.ts#runNightDomainPasses`, `src/farmbench/engine/labor-system.ts#rollInjury` — that owner day state and injury reach persisted state at night.
- `src/farmbench/engine/wellbeing-system.ts#isOwnerUnavailable`, `src/farmbench/engine/wellbeing-system.ts#OWNER_RECOVERY_DAYS`, `src/farmbench/engine/wellbeing-system.ts#OWNER_IMMOBILE_DAYS`, `src/farmbench/engine/scheduler/index.ts#operatorQualifiedForOperation`, `src/farmbench/engine/scheduler/capacity.ts#capacityResourcesForState` — that injury blocks work and changes capacity while the certification exemption does not bypass fatigue.
- `src/farmbench/tools/registry/labor.ts#laborToolEntries`, `src/farmbench/tools/registry/labor-payroll.ts#laborPayrollToolEntries`, `src/farmbench/tools/registry/delegation.ts#delegationToolEntries` — that the owner/delegation tools are exposed once with schemas admitting every action and that payroll skips the owner.
- `src/farmbench/engine/tick.ts#runTick`, `src/farmbench/engine/observe.ts#buildObservation`, `src/farmbench/engine/ledger.ts#postLedgerEntry`, `src/farmbench/engine/scoring.ts#scoreFarmRun`, `src/farmbench/engine/state/invariants.ts#assertStateInvariants` — that owner state, zero-cost labour, blocked off-farm income and NAV survive the next tick and year boundary.

## 5. Scope guardrails

Keep scope focused on the farm owner and the systems that make the owner a working stakeholder. Audit other workers, crops, herds, machines, buyers and contractors only where an owner action directly depends on them (owner capacity binding a work order, owner supervision of a foreman, owner labour at zero cost). **Workers are treated strictly as working capacity: they turn up for work on time and disappear at the end of the day. There is no home life, housing, family, off-duty time or off-farm simulation except the single off-farm-income line explicitly blocked by owner injury, and no succession narrative beyond the terminal `retired`/`deceased` outcome states.** If a mechanic is documented but advisory-only or unwired, finding and documenting that gap is the point of the audit, not a failure of the prompt.

## 6. Deliverables

Use one overall verdict: **Fully functional**, **Partially functional**, **Not functional**, or **Not verifiable**. Give separate technical-support and economic results. A source-only audit may establish a defect or an impossibility, but must not claim runtime success.

Write results to `prompt_results/entity-readiness/workers/farm-owner/` under `prompt_results/`, never to an earlier audit folder. Include a `README.md` index, one document per section-3 stage, `findings-and-fixes.md`, and `verification.md`. Each stage needs an evidence matrix and the complete trace above. Rank findings as Critical (core-loop blocker, state corruption, harness crash or money mint), High (advertised capability dead, materially misleading, economically exploitable or major compliance gap), Medium (partial mechanic, hidden state or material agent friction), or Low (localized schema/document/helper drift). Every finding needs an exact file/symbol fix and a proposed positive and negative regression scenario. Do not modify source, tests, catalogs, configuration or `lat.md/` during the audit.

## Current implementation notes (post-remediation)

New/renamed symbols: `src/farmbench/engine/workforce.ts#MAX_SPEND_AUTHORITY_CENTS`, `src/farmbench/engine/reputation.ts#regulatorStandingView`, `src/farmbench/engine/work-windows.ts#workWindowGateForOrder`, `src/farmbench/engine/delegation.ts#FOREMAN_CRITICAL_OVERRIDE_MIN_SCORE`.
Changed files: `src/farmbench/engine/workforce.ts`, `src/farmbench/engine/delegation.ts`, `src/farmbench/engine/reputation.ts`, `src/farmbench/engine/labor-system.ts`, `src/farmbench/engine/work-windows.ts`, `src/farmbench/engine/scheduler/capacity.ts`, `src/farmbench/engine/community.ts`.
Resolved in current source (do not re-report as open):
- Audit now-fixed items hold: per-role wage bands, the overtime multiplier, `orderHours = 0` at Night, named-lessor standing in NAV, supplier/buyer standing, and certification gates.
- FOR-01 is refined by `FOREMAN_CRITICAL_OVERRIDE_MIN_SCORE`: a high-scoring foreman can override a failed critical review instead of owner-only.
- `MAX_SPEND_AUTHORITY_CENTS` bounds delegated spend and `regulatorStandingView` publishes standing on the observation path.
Remaining caveat: OWN-01..OWN-06 (terminal-outcome observation, off-farm income posting, stale symbol citations) were still OPEN in the matching audit; `MAX_SPEND_AUTHORITY_CENTS` alone does not close them.
