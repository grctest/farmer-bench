# Prompt: The machine-operator specialty (FarmBench individual-entity audit)

You are auditing FarmBench for agentic readiness under **one narrow working role: the `machine_operator` production specialty ("Field and harvest machinery")**. This is not a whole-farm machinery strategy, an equipment-catalog audit, a contractor-hiring guide, or a season simulation. The question is whether this **one worker role** is simulated end to end: its catalog identity and minimum skill, how an agent hires and assigns it, the many field operations it qualifies for, the engine-hour and service discipline of the machines it drives, the condition bands and grounding rules, cold starts and winter lay-up, the fuel reserve, the combine and header setup windows, the contractor fallback when one operator cannot cover capacity, its pay and fatigue and retention, and the exact way an unqualified, fatigued or misconfigured operator becomes a real loss instead of a silent no-op. Everything about the machine operator that a benchmark farmer would need to reason about is in scope; everything that is not the machine operator is out of scope except where a machine operation directly depends on it.

## 1. Read the design docs first, and only these

Read all non-test Markdown files directly under `lat.md/` (exclude `lat.md/tests/**` and `lat.md/.cache/**`), plus root `README.md` and `CHANGELOG.md`. Treat `lat.md/tool-catalog.md`, `lat.md/tool-plumbing.md` and `lat.md/tools.md` as the current implementation map; do not read `plans/` or `deferred/` to establish current status.

Focus especially on:

- `lat.md/machinery-labor.md` — WorkerState, specialties, operator qualification, hiring, standing duties, capacity and contractor fallback.
- `lat.md/scheduler.md` — Work orders, `SPECIALTY_FOR_OPERATION`, `operatorQualifiedForOperation`, machine binding and Night passes.
- `lat.md/machinery-labor.md#Machinery wear` — Engine hours, 100 h service intervals, condition bands, grounding, cold start, lay-up, fuel reserve, combine settings and header crop scope.
- `lat.md/crop-operations.md` — Till, plant, fertilize, harvest, haul, roll, mulch, stone-pick, bale, forage, irrigate and construct work orders.
- `lat.md/crops.md#Yield and harvest` — Crop-specific header fit and harvest losses from machine settings.
- `lat.md/weather.md` — Cold, mud and trafficability that ground a machine or close a field.
- `lat.md/community-welfare.md#Community standing`, `lat.md/community-welfare.md#Counterparty reputation` — Custom-hire and neighbour relationships where capacity is outsourced.
- `lat.md/finance.md`, `lat.md/tool-catalog.md`, `lat.md/tool-domains.md`, `lat.md/tool-plumbing.md` — Payroll, contractor cost, exposed tools, schemas, fallbacks and work-order variants.

From these documents first, understand how the world, the four-phase/365-day phase clock, work orders, machine binding and the public tool surface are supposed to work, and what a complete, safe machine-operator workday is supposed to be able to do.

## 2. Adopt the persona

Adopt the perspective of an AI agent actually playing a full 365-day season through tool calls, hiring and directing a machine operator as the farm's field and harvest capacity. Choose and record a fixed seed, ruleset, opening scenario and horizon; do not assume seed 1 profitability or generic reference profitability proves this role works. The agent inspects its workforce, hires a market candidate or an existing worker, assigns a standing duty, qualifies it against `SPECIALTY_FOR_OPERATION` and `operatorQualifiedForOperation`, matches a machine and header to the crop, tracks engine hours and 100 h service intervals, watches condition bands and grounding below 40, keeps a 5 L fuel reserve, sets combine concave/fan/speed within window, books a contractor when its own capacity is short, pays wages and reconciles service, fuel, contractor cost and any harvest loss through the ledger. It does not run livestock, processing, marketing or other specialties except where a machine operation directly depends on crop state, a machine, a header or a contractor.

Work source-first. Form current findings before consulting any `agent-readiness*/`, `code-quality*/`, sales or environmental audit. Prior reports may preserve finding IDs and suggest probes, but they cannot establish current status. Use `lat locate` or direct reads if semantic search is unavailable. Do not run `bun test`, the full check chain, or a live model provider. Record the seed, ruleset, opening scenario and horizon for any evidence used. A minimal fixed-seed public-dispatcher probe is optional only with explicit operator authorization; otherwise mark runtime behavior as not re-probed. Committed artifacts are dated evidence, not proof that today's source still behaves identically.

Label every material claim **source-verified**, **committed-artifact**, **runtime-probed**, or **historical**. Source-derived arithmetic can prove an impossibility such as a harvest window falling outside the horizon, but it cannot prove that a dispatcher path succeeds.

## 3. Trace the entire end-to-end operational loop for the machine operator

Classify a stage as **fully functional** only when all applicable gates pass:

- **Exposed** — exactly one registry entry; correct phase/domain; provider-visible; exported schema admits every handler action, argument, alias and required alternative; no placeholder or shadow registration.
- **Reachable** — `availableToolsForState`, active-domain/opening-state prerequisites, phase locks, capacity, inventory, cash, certifications and enabling tools let a correct agent arrive without hidden state or caller-forged values.
- **Executed** — dispatcher validation, normalization and idempotency route to the real handler; synchronous actions mutate state; work orders bind qualified resources or queue with an actionable activation path; scheduler/Night systems actually run.
- **Effective** — the intended production, quality, risk, compliance or economic variable changes; dependent reads and settlement consume persisted truth rather than caller labels; every sale outlet enforces the same gates.
- **Observable and recoverable** — observations, status tools, alerts, deadlines and opportunities disclose state, prerequisites and the next enabling tool; rejection codes are specific and non-destructive; retry and recovery paths work.
- **Settled and durable** — cash, receivables, inventory and NAV post once; invariants and snapshots survive the next tick, phase and year boundary; scoring includes the relevant assets and liabilities.
- **Repeatable and economical** — a second cycle or equivalent season path works, guard paths fail safely, and a fixed-seed 365-day run can reach terminal state without harness faults. Report technical support and economic viability separately; neither generic reference profitability nor one seed establishes entity profitability.

For each stage record the public tool/action and exact schema, registration and availability predicate, handler, engine mutation, scheduler/Night caller, persisted state and invariants, observation/alert, ledger/NAV settlement, exact source symbol, and evidence class. A helper, constant, state field or notice without a live caller is not an implemented loop.

Walk every one of these machine-operator-specific stages and decide whether the described reality is actually present, reachable and consequential:

1. **Identity, role and reachability.** Verify `WORKER_SPECIALTIES.machine_operator` is a distinct production specialty with `minSkill = 0.6` and description "Field and harvest machinery", that it is loadable and provider-visible, and that `manage_workforce` can hire or assign it. Check that the worker is a `WorkerState` with a unique ID and a specialty recorded on the worker seam (`WorkerSeamState`), that `workerAvailable` gates it, and that no alias collapses machine_operator into a generic field worker, a spray hand or a contractor. Confirm the role is reachable in the opening state without caller-forged qualifications or hidden prerequisites.

2. **Best and worst working conditions and assignment.** Good conditions are a serviceable machine in good condition, a matched header, adequate fuel above the 5 L reserve, a trafficable field and a qualified, rested operator on a standing duty. Worst conditions are a grounded machine below condition 40, a cold-start or winter lay-up state, mud, a mismatched header, low fuel, low skill or an operator already at capacity. Verify the assignment path reads `SPECIALTY_FOR_OPERATION`, machine condition, weather and worker state before binding, and that assigning under bad conditions is rejected or penalised rather than silently accepted.

3. **Skill, qualification and training.** Verify `SPECIALTY_FOR_OPERATION` maps till, plant, fertilize, harvest, haul, transport, roll, mulch, stone_pick, bale_straw, forage operations, irrigate and construct to `machine_operator`, and that no other specialty silently covers those operations. Check that `operatorQualifiedForOperation` verifies both the worker's specialty and minimum skill (0.6) before a work order binds, that coaching or training raises skill measurably, and that a low-skill operator behaves differently in loss and breakdown risk from a high-skill one. Note that unlike the spray hand, this role has no spray/WPS certification requirement — confirm no false gate is imposed.

4. **Scheduling, capacity and fatigue.** Verify a standing duty set with `setStandingDuty` places the operator on the right days, that `workerAvailable` respects duty assignments, hours and fatigue, and that `runNightDomainPasses` advances rest and availability at Night. Check that one operator cannot drive two machines at once, that fatigue or overtime changes no-show or injury risk via `noShowProbFor` and `heatInjuryFactor`, and that an over-capacity request queues or routes to a contractor with an actionable activation path rather than being paid and dropped.

5. **Task assignment, review and delegation.** Verify `TASK_KIND_SPECS` includes each mapped operation with `machine_operator` as the required specialty, that a work order binds machine plus operator through `SPECIALTY_FOR_OPERATION`, and that `operatorQualifiedForOperation` is re-checked at execution. Check `reliabilityScoreFor` affects dependability, that `ORG_OWNER_ID` governs who may delegate, and that a rejected order rolls back without consuming fuel or engine hours or minting crop work.

6. **Payroll, morale and retention.** Verify wages are posted once through `postLedgerEntry`, that pay reconciles with hours and duty assignments, and that morale, reliability and retention respond to consistent work, fair pay and breakdown or safety incidents. Check that a morale or pay failure produces a visible consequence rather than a silent state field, and that firing or rehiring through `hireMarketCandidate`/`hireWorker` yields a coherent worker identity whose skill and history are not silently duplicated or reconstructed.

7. **Safety, PPE and health.** Verify `PPE_PROFILES` define the required protective equipment for machinery work and that the work order checks or consumes it, that `LABOUR_FILING_IDS` cover required operator filings, and that `heatInjuryFactor` raises injury risk in hot conditions. Check that missing PPE, an expired filing or a heat injury materially changes the outcome and is observable, not just a notice, and that the operator's health state persists across Night passes.

8. **Performance, coaching and autonomy.** Verify the operator's performance feeds `reliabilityScoreFor` and skill progression, that coaching raises skill measurably, and that the operator executes within the autonomy the standing duty and work order grant. Check that the agent can see a performance score and a next enabling action (retrain, reassign, replace, service the machine), and that a high-skill operator avoids or reduces the losses a low-skill one incurs.

9. **Engine hours, service intervals and condition.** Verify every machine operation accrues engine hours and that a 100 h service interval triggers a real service requirement, with condition bands decaying through use. Check that condition below 40 grounds the machine, that overdue service raises breakdown risk or blocks binding, that service cost and downtime are posted and observable, and that the agent can see hours-to-service and condition before committing an operator to a long day.

10. **Cold start, winter lay-up, fuel reserve and trafficability.** Verify a cold-start penalty and a winter lay-up state exist and are consumed by the scheduler, that the 5 L fuel reserve blocks an order that would run the machine dry, and that wet or frozen field trafficability can ground a machine. Check that each of these changes execution or cost rather than only emitting a notice, and that recovery (warm-up, de-lay-up, refuel, wait for trafficability) is reachable through a public tool.

11. **Combine setup, header scope and harvest losses.** Verify a harvest order requires a header whose crop scope covers the standing crop and a combine configured within concave, fan and ground-speed windows. Check that `headerCoversCrop` and the combine setting windows are consumed at execution, that a mismatched header or out-of-window setting raises real harvest loss persisted on the lot, and that the operator's skill or fatigue modulates those losses rather than the settings being cosmetic.

12. **Contractor fallback when capacity is short.** Verify that when no qualified operator or machine is available, the scheduler can route the operation to a contractor with a posted cost and capacity limit, rather than silently dropping the work. Check that contractor capacity, cost and availability are visible, that a contractor cannot bypass the same crop and setting gates, and that the fallback reaches `buildSettlementTicket`-style or ledger settlement for its cost.

13. **Failure modes, economics, invariants and repeatability.** Confirm the named failures are real and consequential: an unqualified operator, a grounded or out-of-fuel machine, an overdue service, a mismatched header, an out-of-window combine and a capacity shortfall. Reconcile a fixed-seed 365-day run through wages, fuel, service, contractor cost and harvest losses into `postLedgerEntry`, `scoreFarmRun` and `assertStateInvariants`. Repeat a second cycle to prove hours, condition, skill and certification state are durable, and prove guard paths fail safely without minting crop work or erasing cost. Report technical support and economic viability separately; do not infer role profitability from the scripted reference or one seed.

## 4. Verify reality against intent in the codebase

Re-derive reality from current code. Start at `TOOL_REGISTRY`, follow `providerVisibleTools`/`exportToolSchemas`, `availableToolsForState`, `validateToolArgs`/`normalizeToolArgKeys`, and `invokeTool`, then trace handler → engine mutation → scheduler/Night → observation → ledger/scoring → invariants. Search for callers of every named helper. Check success and rejection/rollback paths, duplicate registrations, schema parity, caller-controlled economics, units and integer quantities, ID uniqueness, phase/horizon boundaries, and persistence across a tick.

Specifically verify:

- `src/farmbench/engine/workforce.ts#WORKER_SPECIALTIES`, `src/farmbench/engine/workforce.ts#setStandingDuty`, `src/farmbench/engine/labor.ts#WorkerState`, `src/farmbench/engine/labor.ts#workerAvailable`, `src/farmbench/engine/labor-system.ts#runNightDomainPasses`, `src/farmbench/engine/labour-management.ts#hireMarketCandidate`, `src/farmbench/engine/labour-management.ts#hireWorker` — that the specialty, hiring, duty, rest and Night advancement are live. The previously cited `src/farmbench/engine/labor-management.ts` (American spelling) does not exist; keep the old citation visible as a documentation-drift finding and verify the British-spelling module is the single live hiring authority rather than silently deleting the reference.
- `src/farmbench/engine/scheduler/index.ts#SPECIALTY_FOR_OPERATION`, `src/farmbench/engine/scheduler/index.ts#operatorQualifiedForOperation` — that every mapped operation binds only a qualified machine_operator and is blocked otherwise.
- `src/farmbench/engine/task-assignments.ts#TASK_KIND_SPECS`, `src/farmbench/engine/task-assignments.ts#noShowProbFor`, `src/farmbench/engine/task-assignments.ts#reliabilityScoreFor`, `src/farmbench/engine/delegation.ts#ORG_OWNER_ID` — that task kinds, no-show, reliability and delegation authority are wired.
- `src/farmbench/engine/labour-compliance.ts#PPE_PROFILES`, `src/farmbench/engine/labour-compliance.ts#LABOUR_FILING_IDS`, `src/farmbench/engine/safety-system.ts#heatInjuryFactor` — that PPE, filings and heat injury have real callers.
- `src/farmbench/engine/observe.ts#buildObservation`, `src/farmbench/engine/tick.ts#runTick`, `src/farmbench/engine/ledger.ts#postLedgerEntry`, `src/farmbench/engine/scoring.ts#scoreFarmRun`, `src/farmbench/engine/state/invariants.ts#assertStateInvariants` — that machine hours, condition, operator state, cost and loss survive the next tick and year boundary.

## 5. Scope guardrails

Keep scope focused on the machine operator as **working capacity only**. Workers turn up for work on time and disappear at the end of the day; there is no home life, housing, family or off-duty simulation, and that boundary is not a gap to report. Do not audit crop phenology, the machine catalog in its own right, marketing or other specialties except where a machine operation directly depends on a machine, a header, a crop or a contractor. Hired labour and contractors are capacity inputs here, not lifestyle simulations. If a mechanic is documented but advisory-only or unwired, finding and documenting that gap is the point of the audit, not a failure of the prompt.

## 6. Deliverables

Use one overall verdict: **Fully functional**, **Partially functional**, **Not functional**, or **Not verifiable**. Give separate technical-support and economic results. A source-only audit may establish a defect or an impossibility, but must not claim runtime success.

Write results to `prompt_results/entity-readiness/workers/machine-operator-specialty/` under `prompt_results/`, never to an earlier audit folder. Include a `README.md` index, one document per section-3 stage, `findings-and-fixes.md`, and `verification.md`. Each stage needs an evidence matrix and the complete trace above. Rank findings as Critical (core-loop blocker, state corruption, harness crash or money mint), High (advertised capability dead, materially misleading, economically exploitable or major compliance gap), Medium (partial mechanic, hidden state or material agent friction), or Low (localized schema/document/helper drift). Every finding needs an exact file/symbol fix and a proposed positive and negative regression scenario. Do not modify source, tests, catalogs, configuration or `lat.md/` during the audit.

## Current implementation notes (post-remediation)

New/renamed symbols: `src/farmbench/engine/machinery.ts#COLD_WEAR_MULTIPLIER`, `src/farmbench/engine/machinery.ts#COLD_START_UPSET_PCT`, `src/farmbench/engine/work-windows.ts#workWindowGateForOrder`, `src/farmbench/engine/work-windows.ts#workWindowOperationForOrder`.
Changed files: `src/farmbench/engine/workforce.ts`, `src/farmbench/engine/delegation.ts`, `src/farmbench/engine/reputation.ts`, `src/farmbench/engine/labor-system.ts`, `src/farmbench/engine/work-windows.ts`, `src/farmbench/engine/scheduler/capacity.ts`, `src/farmbench/engine/community.ts`.
Resolved in current source (do not re-report as open):
- Cold-start, lay-up and fuel gates are shared pre-bind/activation gates in `scheduler/machine-capability.ts` returning `COLD_START_REFUSED`/`MACHINE_LAID_UP`/`FUEL_EMPTY` with enabling tools.
- Combine setting-window consumers are live in `machinery.ts` with persisted loss.
- `workWindowGateForOrder` is the exported order-level work-window authority.
Remaining caveat: MO-01..MO-05 were still OPEN in the matching audit (skill not modulating breakdown, advisory contractor fallback, seam-only role-free specialty, hire-market/wage-band drift, Night duty hours). No runtime probe was performed.
