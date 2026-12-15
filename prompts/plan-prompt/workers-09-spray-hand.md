# Prompt: The spray hand (FarmBench individual-entity audit)

You are auditing FarmBench for agentic readiness under **one narrow working role: the `spray_hand` production specialty ("Crop-protection application")**. This is not a whole-farm labour strategy, a crop-protection product guide, a sprayer-equipment audit, or a season simulation. The question is whether this **one worker role** is simulated end to end: its catalog identity and minimum skill, how an agent hires and assigns it, the two certifications it must hold before a spray order can bind, the fatigue and scheduling that govern when it can work, the label/PHI/REI/plant-back/buffer gates its work must respect, the drift and neighbour-notification and pollinator consequences, the rinsate/changeover and calibration discipline, its pay and morale and retention, and the exact way a bad application becomes a real compliance or economic loss instead of a silent no-op. Everything about the spray hand that a benchmark farmer would need to reason about is in scope; everything that is not the spray hand is out of scope except where a spray action directly depends on it.

## 1. Read the design docs first, and only these

Read all non-test Markdown files directly under `lat.md/` (exclude `lat.md/tests/**` and `lat.md/.cache/**`), plus root `README.md` and `CHANGELOG.md`. Treat `lat.md/tool-catalog.md`, `lat.md/tool-plumbing.md` and `lat.md/tools.md` as the current implementation map (`agent-readiness.md`, `remediation-state.md`, `code-quality-improvements.md` and `navigation.md` are absent from this checkout); do not read `plans/` or `deferred/` to establish current status.

Focus especially on:

- `lat.md/machinery-labor.md` — WorkerState, specialties, certifications, hiring, standing duties, capacity and contractor fallback.
- `lat.md/scheduler.md` — Work orders, `SPECIALTY_FOR_OPERATION`, spray certification gates, operator qualification and Night passes.
- `lat.md/crop-operations.md` — Interventions, crop-protection application, PHI/REI and quality settlement.
- `lat.md/crops.md` — Spray windows, flowering and pollinator sensitivity, disease and weed pressure.
- `lat.md/land-water.md` — Buffer strips, water bodies and drift-sensitive neighbouring ground.
- `lat.md/weather.md` — Wind, humidity, leaf wetness and rain that open or close a spray window.
- `lat.md/community-welfare.md#Community standing`, `lat.md/community-welfare.md#Counterparty reputation` — Neighbour standing, drift complaints and counterparty trust.
- `lat.md/finance.md`, `lat.md/tool-catalog.md`, `lat.md/tool-domains.md`, `lat.md/tool-plumbing.md` — Payroll ledger, exposed tools, schemas, fallbacks and work-order variants.

From these documents first, understand how the world, the four-phase/365-day phase clock, work orders, certification gates and the public tool surface are supposed to work, and what a complete, compliant spray-hand workday is supposed to be able to do.

## 2. Adopt the persona

Adopt the perspective of an AI agent actually playing a full 365-day season through tool calls, hiring and directing a spray hand as the farm's crop-protection capacity. Choose and record a fixed seed, ruleset, opening scenario and horizon; do not assume seed 1 profitability or generic reference profitability proves this role works. The agent inspects its workforce, hires a market candidate or an existing worker, sets a standing duty, sends that worker to certification exams until both required credentials pass, then assigns label-compliant spray work orders with the right product, rate, buffer and REI, watching wind and hives and neighbours, paying wages and defending morale, and reconciling wages, chemical cost and any drift or label penalty through the ledger. It does not run livestock, processing, marketing or any other specialty except where a spray action directly depends on crop state, a machine, a neighbour or a hired applicator.

Work source-first. Form current findings before consulting any `agent-readiness*/`, `code-quality*/`, sales or environmental audit. Prior reports may preserve finding IDs and suggest probes, but they cannot establish current status. Use `lat locate` or direct reads if semantic search is unavailable. Do not run `bun test`, the full check chain, or a live model provider. Record the seed, ruleset, opening scenario and horizon for any evidence used. A minimal fixed-seed public-dispatcher probe is optional only with explicit operator authorization; otherwise mark runtime behavior as not re-probed. Committed artifacts are dated evidence, not proof that today's source still behaves identically.

Label every material claim **source-verified**, **committed-artifact**, **runtime-probed**, or **historical**. Source-derived arithmetic can prove an impossibility such as a harvest window falling outside the horizon, but it cannot prove that a dispatcher path succeeds.

## 3. Trace the entire end-to-end operational loop for the spray hand

Classify a stage as **fully functional** only when all applicable gates pass:

- **Exposed** — exactly one registry entry; correct phase/domain; provider-visible; exported schema admits every handler action, argument, alias and required alternative; no placeholder or shadow registration.
- **Reachable** — `availableToolsForState`, active-domain/opening-state prerequisites, phase locks, capacity, inventory, cash, certifications and enabling tools let a correct agent arrive without hidden state or caller-forged values.
- **Executed** — dispatcher validation, normalization and idempotency route to the real handler; synchronous actions mutate state; work orders bind qualified resources or queue with an actionable activation path; scheduler/Night systems actually run.
- **Effective** — the intended production, quality, risk, compliance or economic variable changes; dependent reads and settlement consume persisted truth rather than caller labels; every sale outlet enforces the same gates.
- **Observable and recoverable** — observations, status tools, alerts, deadlines and opportunities disclose state, prerequisites and the next enabling tool; rejection codes are specific and non-destructive; retry and recovery paths work.
- **Settled and durable** — cash, receivables, inventory and NAV post once; invariants and snapshots survive the next tick, phase and year boundary; scoring includes the relevant assets and liabilities.
- **Repeatable and economical** — a second cycle or equivalent season path works, guard paths fail safely, and a fixed-seed 365-day run can reach terminal state without harness faults. Report technical support and economic viability separately; neither generic reference profitability nor one seed establishes entity profitability.

For each stage record the public tool/action and exact schema, registration and availability predicate, handler, engine mutation, scheduler/Night caller, persisted state and invariants, observation/alert, ledger/NAV settlement, exact source symbol, and evidence class. A helper, constant, state field or notice without a live caller is not an implemented loop.

Walk every one of these spray-hand-specific stages and decide whether the described reality is actually present, reachable and consequential:

1. **Identity, role and reachability.** Verify `WORKER_SPECIALTIES.spray_hand` is a distinct production specialty with `minSkill = 0.6` and description "Crop-protection application", that it is loadable and provider-visible, and that `manage_workforce` can actually hire or assign it. Check that the worker is a `WorkerState` with a unique ID and a specialty recorded on the worker seam (`WorkerSeamState`), that `workerAvailable` gates it, and that no alias collapses spray_hand into a generic field worker or an equipment operator. Confirm the role is reachable in the opening state without caller-forged credentials or hidden prerequisites.

2. **Best and worst working conditions and assignment.** Good conditions are a labelled product in stock, a calibrated sprayer, favourable wind and humidity, an open spray window, a dry field with buffers respected, and a certified, rested worker on a standing duty. Worst conditions are high wind or rain, a flowering crop beside foraging hives, a sensitive neighbour downwind, low skill, expired certification or a worker already at capacity. Verify the assignment path reads crop stage, weather, neighbour sensitivity and worker state before binding, and that assigning under bad conditions is rejected or penalised rather than silently accepted.

3. **Skill, certification and training.** Spraying requires **both** `sprayer_applicator` and `wps_handler` certification. Verify both IDs are present in `CERT_EXAM_IDS`, that `attemptCertification` charges `CERT_EXAM_COST_CENTS = 6000` per attempt, uses a base pass probability of 0.7 scaled by the worker's skill, enforces `MAX_CERT_ATTEMPTS = 12` and a 7-day cooldown, and adds +0.1 skill on a pass. Confirm failed attempts, cooldowns and the cost are persisted and observable, that `SPECIALTY_FOR_OPERATION` maps `spray` to `spray_hand`, and that `SPRAY_REQUIRED_CERTIFICATION`/`WPS_REQUIRED_CERTIFICATION` and `operatorQualifiedForOperation` block an uncertified worker from binding a spray work order.

4. **Scheduling, capacity and fatigue.** Verify a standing duty set with `setStandingDuty` actually places the worker on the right days, that `workerAvailable` respects duty assignments, work hours and fatigue, and that `runNightDomainPasses` advances rest and availability at Night. Check that a spray order cannot bind a worker already committed to another task, that fatigue or overtime changes no-show or injury risk, and that an over-capacity request queues with an actionable activation path rather than being paid and dropped.

5. **Task assignment, review and delegation.** Verify `TASK_KIND_SPECS` includes the spray task kind with its required specialty and certification, that a work order binds the spray hand through `manage_workforce` and `SPECIALTY_FOR_OPERATION`, and that `operatorQualifiedForOperation` is re-checked at execution. Check `noShowProbFor` and `reliabilityScoreFor` affect whether the worker appears and how dependable the role is, that `ORG_OWNER_ID` governs who may delegate, and that a review or rejection path rolls back the order without consuming chemicals or minting crop quality.

6. **Payroll, morale and retention.** Verify wages are posted once through `postLedgerEntry`, that pay reconciles with hours and duty assignments, and that morale, reliability and retention respond to consistent work, fair pay and safety incidents. Check that a morale or pay failure produces a visible consequence (lower reliability, higher no-show, attrition) rather than a silent state field, and that firing or rehiring through `hireMarketCandidate`/`hireWorker` produces a coherent worker identity whose certifications and skill are not silently duplicated or reconstructed.

7. **Safety, PPE and health.** Verify `PPE_PROFILES` define the required protective equipment for a spray application and that the work order checks or consumes it, that `LABOUR_FILING_IDS` cover the required labour and pesticide-applicator filings, and that `heatInjuryFactor` raises injury risk in hot conditions. Check that a missing PPE profile, an expired filing or a heat injury materially changes the outcome and is observable, not just a notice, and that the worker's health state persists across Night passes.

8. **Performance, coaching and autonomy.** Verify the spray hand's performance feeds `reliabilityScoreFor` and skill progression, that coaching or training raises skill measurably, and that the worker executes within the autonomy the standing duty and work order grant. Check that the agent can see a performance score and a next enabling action (retrain, reassign, replace), and that a high-skill certified worker behaves differently from a low-skill one in application quality and drift risk.

9. **Label, PHI, REI, plant-back and buffer gates.** Verify every spray work order enforces the product label rate, the pre-harvest and re-entry intervals, plant-back restrictions and buffer setbacks before the application is accepted. Check that a PHI or REI violation blocks the related harvest or field entry, that plant-back limits persist on field history, and that these gates are consumed at execution and published in observations rather than existing as advisory text.

10. **Drift, neighbours and pollinators.** Verify `driftComplaintRisk` and `recordNeighbourComplaint` turn an upwind, high-wind or high-rate application into a real complaint that lowers neighbour standing through `adjustNeighbourStanding`. Check that neighbour notification is required before spraying near sensitive ground, that pollinator and beekeeper coordination gates a flowering crop, and that a drift event has a concrete economic and reputational consequence rather than a log line.

11. **Rinsate, changeover, calibration and hygiene.** Verify sprayer calibration and rinse/changeover hygiene affect the applied rate: an uncalibrated sprayer over-applies and an incompletely cleaned sprayer carries over the previous product. Check that a calibration state and a cleanout record persist on the machine and work order, that changeover residue reaches crop quality or a violation, and that the agent can see and correct a sprayer that is out of tolerance before it binds the order.

12. **Failure modes.** Confirm the four named failures are real and consequential: a label violation, an uncalibrated over-application, a drift complaint and a missed REI. For each, verify the guard path fails safely — no crop quality minted, no chemical cost erased, no standing silently unchanged — and that recovery (re-spray within label, apology and standing repair, worker replacement) is actionable through a public tool rather than a hidden reset.

13. **Economics, invariants and repeatability.** Reconcile a fixed-seed 365-day run through hiring, certification exam costs, wages, chemical cost, calibration and any drift or label penalty into `postLedgerEntry`, `scoreFarmRun` and `assertStateInvariants`. Repeat a second spray cycle to prove certifications, skill, cooldowns and standing are durable, and prove guard paths fail safely (uncertified worker, expired REI, high wind, no PPE). Report technical support and economic viability separately; do not infer role profitability from the scripted reference or one seed.

## 4. Verify reality against intent in the codebase

Re-derive reality from current code. Start at `TOOL_REGISTRY`, follow `providerVisibleTools`/`exportToolSchemas`, `availableToolsForState`, `validateToolArgs`/`normalizeToolArgKeys`, and `invokeTool`, then trace handler → engine mutation → scheduler/Night → observation → ledger/scoring → invariants. Search for callers of every named helper. Check success and rejection/rollback paths, duplicate registrations, schema parity, caller-controlled economics, units and integer quantities, ID uniqueness, phase/horizon boundaries, and persistence across a tick.

Specifically verify:

- `src/farmbench/engine/workforce.ts#WORKER_SPECIALTIES`, `src/farmbench/engine/workforce.ts#CERT_EXAM_IDS`, `src/farmbench/engine/workforce.ts#attemptCertification`, `src/farmbench/engine/workforce.ts#setStandingDuty` — that spray_hand, both spray certifications, exam cost/pass/cooldown/attempt cap and duty assignment are implemented and persisted.
- `src/farmbench/engine/scheduler/index.ts#SPECIALTY_FOR_OPERATION`, `src/farmbench/engine/scheduler/index.ts#SPRAY_REQUIRED_CERTIFICATION`, `src/farmbench/engine/scheduler/index.ts#WPS_REQUIRED_CERTIFICATION`, `src/farmbench/engine/scheduler/index.ts#operatorQualifiedForOperation` — that a spray order binds only a qualified spray_hand and is blocked otherwise.
- `src/farmbench/engine/labor.ts#WorkerState`, `src/farmbench/engine/labor.ts#workerAvailable`, `src/farmbench/engine/labor-system.ts#runNightDomainPasses`, `src/farmbench/engine/labour-management.ts#hireMarketCandidate`, `src/farmbench/engine/labour-management.ts#hireWorker` — that hiring, availability, rest and Night advancement are live. The previously cited `src/farmbench/engine/labor-management.ts` (American spelling) does not exist; keep the old citation visible as a documentation-drift finding and verify the British-spelling module is the single live hiring authority rather than silently deleting the reference.
- `src/farmbench/engine/labour-compliance.ts#PPE_PROFILES`, `src/farmbench/engine/labour-compliance.ts#LABOUR_FILING_IDS`, `src/farmbench/engine/safety-system.ts#heatInjuryFactor` — that PPE, filings and heat injury have real callers.
- `src/farmbench/engine/task-assignments.ts#TASK_KIND_SPECS`, `src/farmbench/engine/task-assignments.ts#noShowProbFor`, `src/farmbench/engine/task-assignments.ts#reliabilityScoreFor`, `src/farmbench/engine/delegation.ts#ORG_OWNER_ID` — that task assignment, no-show, reliability and delegation authority are wired.
- `src/farmbench/engine/community.ts#adjustNeighbourStanding`, `src/farmbench/engine/community.ts#recordNeighbourComplaint`, `src/farmbench/engine/community.ts#driftComplaintRisk` — that a drift event reaches neighbour standing.
- `src/farmbench/engine/observe.ts#buildObservation`, `src/farmbench/engine/tick.ts#runTick`, `src/farmbench/engine/ledger.ts#postLedgerEntry`, `src/farmbench/engine/scoring.ts#scoreFarmRun`, `src/farmbench/engine/state/invariants.ts#assertStateInvariants` — that the worker state, cost and consequence survive the next tick and year boundary.

## 5. Scope guardrails

Keep scope focused on the spray hand as **working capacity only**. Workers turn up for work on time and disappear at the end of the day; there is no home life, housing, family or off-duty simulation, and that boundary is not a gap to report. Do not audit crop phenology, machinery design, marketing or other specialties except where a spray action directly depends on crop state, a sprayer, a neighbour or a hired applicator. Hired labour and contractors are capacity inputs here, not lifestyle simulations. If a mechanic is documented but advisory-only or unwired, finding and documenting that gap is the point of the audit, not a failure of the prompt.

## 6. Deliverables

Use one overall verdict: **Fully functional**, **Partially functional**, **Not functional**, or **Not verifiable**. Give separate technical-support and economic results. A source-only audit may establish a defect or an impossibility, but must not claim runtime success.

Write results to `prompt_results/entity-readiness/workers/spray-hand/` under `prompt_results/`, never to an earlier audit folder. Include a `README.md` index, one document per section-3 stage, `findings-and-fixes.md`, and `verification.md`. Each stage needs an evidence matrix and the complete trace above. Rank findings as Critical (core-loop blocker, state corruption, harness crash or money mint), High (advertised capability dead, materially misleading, economically exploitable or major compliance gap), Medium (partial mechanic, hidden state or material agent friction), or Low (localized schema/document/helper drift). Every finding needs an exact file/symbol fix and a proposed positive and negative regression scenario. Do not modify source, tests, catalogs, configuration or `lat.md/` during the audit.

## Current implementation notes (post-remediation)

New/renamed symbols: `src/farmbench/engine/application-constraints.ts#sprayDriftDecision`, `src/farmbench/engine/application-constraints.ts#windMphFromMs`, `src/farmbench/engine/application-constraints.ts#windTowardSensitiveFromBearing`, `src/farmbench/engine/application-constraints.ts#applicationConditionsFromGeometry`.
Changed files: `src/farmbench/engine/workforce.ts`, `src/farmbench/engine/delegation.ts`, `src/farmbench/engine/reputation.ts`, `src/farmbench/engine/labor-system.ts`, `src/farmbench/engine/work-windows.ts`, `src/farmbench/engine/scheduler/capacity.ts`, `src/farmbench/engine/community.ts`.
Resolved in current source (do not re-report as open):
- Audit resolved items hold: `SPRAY_REQUIRED_CERTIFICATION`/`WPS_REQUIRED_CERTIFICATION` gate assignment and strict mode hard-blocks on wind/rain.
- Drift is now a typed decision via `sprayDriftDecision` with `DRIFT_MIN_WIND_MS`/`MPH_PER_MS` unit conversion.
- `windTowardSensitiveFromBearing` and `applicationConditionsFromGeometry` derive the geometry inputs.
Remaining caveat: SPRAY-01..SPRAY-07 were still OPEN in the matching audit, led by SPRAY-01 (caller-supplied `bufferM` disables the buffer hard block). No runtime probe was performed.
