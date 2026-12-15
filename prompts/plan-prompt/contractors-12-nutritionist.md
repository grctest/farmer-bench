# Prompt: The nutritionist specialist (FarmBench individual-entity audit)

You are auditing FarmBench for agentic readiness under **one narrow entity: the `nutritionist` paid specialist ("Nutritionist")**. This is not a ration-optimization strategy, a feed-mill audit, a livestock-production simulation, or a whole-farm season. The question is whether this **one hireable expert** is simulated end to end: its specialist ID and discovery, its 12000¢ fee and 2-day reply lag, its 0.82 accuracy and 0.10 bias, its declared `CONFLICT OF INTEREST = true` and `nutrition` topic scope, the brief/capacity rules (`MAX_CONSULTATIONS = 24`, `MAX_CONSULTS_PER_SPECIALIST = 6`, `MIN_BRIEF_CHARS = 12`, `briefQuality = clamp(0.6 + len/200, 0.5, 1)`), the `consult.reliability` reply stream and `CONSULT_REPLY_READY` notice, the bounded suggestion set (`investigate`, `treat`, `change_plan`, `seek_second_opinion`, `no_action`), the rule that low confidence or a conflict drives `seek_second_opinion`, and the substance of its advice — ration/FCR, phase feeds, mineral balancing and copper-safety guidance through `assessCopperRisk`. Everything about the nutritionist that a benchmark farmer would need to reason about is in scope; everything that is not the nutritionist is out of scope except where its advice directly depends on it.

## 1. Read the design docs first, and only these

Read all non-test Markdown files directly under `lat.md/` (exclude `lat.md/tests/**` and `lat.md/.cache/**`), plus root `README.md` and `CHANGELOG.md`. Treat `lat.md/tool-catalog.md`, `lat.md/tool-plumbing.md`, `lat.md/tools.md` and the `lat.md/lat.md` index as the current implementation map (`lat.md/agent-readiness.md`, `lat.md/remediation-state.md`, `lat.md/code-quality-improvements.md` and `lat.md/navigation.md` are absent from this checkout); do not read `plans/` or `deferred/` to establish current status.

Focus especially on:

- `lat.md/information-programs.md#Professional consultations` — specialist catalog, topic scope, conflict flag, brief quality, reliability stream, suggestion set and reply lag.
- `lat.md/livestock-systems.md#Nutrition and growth` — rations, FCR, phase feeds, mineral balancing and copper safety.
- `lat.md/livestock.md`, `lat.md/livestock-systems.md#Disease and health` — production response, toxicity and herd state that advice can change.
- `lat.md/simulation.md`, `lat.md/scheduler.md` — feed changes as real work orders and Night activation.
- `lat.md/finance.md`, `lat.md/finance-night.md`, `lat.md/community-welfare.md#Counterparty reputation` — `professional_fees`, cash settlement, NAV and counterparty standing.
- `lat.md/tool-catalog.md`, `lat.md/tool-domains.md`, `lat.md/tool-plumbing.md`, `lat.md/tools.md` — `request_consultation`, ration/feed tools, schemas and fallbacks.

From these documents first, understand how the world, the four-phase/365-day phase clock, work orders and the public tool surface are supposed to work, and what a complete nutritionist consultation cycle is supposed to be able to do.

## 2. Adopt the persona

Adopt the perspective of an AI agent playing a full 365-day season whose herd has a poor feed-conversion ratio, a mineral imbalance or a copper-safety question, and who must decide whether to pay for nutritionist advice before changing the ration. Choose and record a fixed seed, ruleset, opening scenario and horizon; do not assume seed 1 profitability or generic reference profitability proves this specialist works. The agent writes a brief of at least 12 characters, stays inside the `nutrition` topic and the 24/6 budget, pays 12000¢, waits two days for the reply on `consult.reliability`, reads the suggestion with 0.82 accuracy and 0.10 bias, and accounts for the declared conflict of interest: a conflicted or low-confidence answer should be `seek_second_opinion`, not a confident recommendation to buy a product. It then chooses `investigate`, `treat`, `change_plan`, a second opinion or `no_action`, and knows that advice changes no herd or feed state until a real ration action runs. Copper advice must be checked against `assessCopperRisk` rather than accepted at face value.

Work source-first. Form current findings before consulting any `agent-readiness*/`, `code-quality*/`, sales or environmental audit. Prior reports may preserve finding IDs and suggest probes, but they cannot establish current status. Use `lat locate` or direct reads if semantic search is unavailable. Do not run `bun test`, the full check chain, or a live model provider. Record the seed, ruleset, opening scenario and horizon for any evidence used. A minimal fixed-seed public-dispatcher probe is optional only with explicit operator authorization; otherwise mark runtime behavior as not re-probed. Committed artifacts are dated evidence, not proof that today's source still behaves identically.

Label every material claim **source-verified**, **committed-artifact**, **runtime-probed**, or **historical**. Source-derived arithmetic can prove an impossibility such as a harvest window falling outside the horizon, but it cannot prove that a dispatcher path succeeds.

## 3. Trace the entire end-to-end operational loop for the nutritionist

Classify a stage as **fully functional** only when all applicable gates pass:

- **Exposed** — exactly one registry entry; correct phase/domain; provider-visible; exported schema admits every handler action, argument, alias and required alternative; no placeholder or shadow registration.
- **Reachable** — `availableToolsForState`, active-domain/opening-state prerequisites, phase locks, capacity, inventory, cash, certifications and enabling tools let a correct agent arrive without hidden state or caller-forged values.
- **Executed** — dispatcher validation, normalization and idempotency route to the real handler; synchronous actions mutate state; work orders bind qualified resources or queue with an actionable activation path; scheduler/Night systems actually run.
- **Effective** — the intended production, quality, risk, compliance or economic variable changes; dependent reads and settlement consume persisted truth rather than caller labels; every sale outlet enforces the same gates.
- **Observable and recoverable** — observations, status tools, alerts, deadlines and opportunities disclose state, prerequisites and the next enabling tool; rejection codes are specific and non-destructive; retry and recovery paths work.
- **Settled and durable** — cash, receivables, inventory and NAV post once; invariants and snapshots survive the next tick, phase and year boundary; scoring includes the relevant assets and liabilities.
- **Repeatable and economical** — a second cycle or equivalent season path works, guard paths fail safely, and a fixed-seed 365-day run can reach terminal state without harness faults. Report technical support and economic viability separately; neither generic reference profitability nor one seed establishes entity profitability.

For each stage record the public tool/action and exact schema, registration and availability predicate, handler, engine mutation, scheduler/Night caller, persisted state and invariants, observation/alert, ledger/NAV settlement, exact source symbol, and evidence class. A helper, constant, state field or notice without a live caller is not an implemented loop.

Walk every one of these nutritionist-specific stages and decide whether the described reality is actually present, reachable and consequential:

1. **Identity, service ID and how the agent discovers it.** Verify the specialist ID is exactly `nutritionist`, that `SPECIALISTS` carries the display name, 12000¢ fee, 2-day lag, 0.82 reliability, 0.10 bias, `CONFLICT OF INTEREST = true` and `nutrition` topic, that `SPECIALIST_TOPICS` routes `nutrition` to it, and that `consultationToolEntries` exposes `request_consultation` once with a complete schema. Check `exportToolSchemas` publishes it provider-visible with every argument and alias.

2. **What it actually does versus what it only records.** Verify a consultation yields a suggestion on the `consult.reliability` stream and does NOT itself change feed inventory, FCR or herd state; the real effect must come from a subsequent ration or feed action. Check that no hidden caller turns advice into a free ration change, and that conflict-driven advice is distinguishable from an executed action. Flag any path where the 12000¢ fee alone improves production.

3. **Best and worst time to hire: lag windows and production cycles.** Best time is at a phase-feed transition, a rising FCR or before a mineral deficiency becomes clinical, so the 2-day lag fits inside the feeding cycle; too early means feeding a balanced herd and paying for nothing; too late means production loss or toxicity is already established. Verify `advanceConsultationNight` enforces the lag and that observations show ration, FCR and mineral state before the agent commits.

4. **Booking, lead time and capacity.** Verify `requestConsultation` enforces `MAX_CONSULTATIONS = 24` and `MAX_CONSULTS_PER_SPECIALIST = 6`, requires a brief of at least 12 characters, and schedules the reply two days ahead through `advanceConsultationNight`. Check exhausted budgets and short briefs reject without charge, that the reply queues with an actionable activation path, and that no caller can forge a reply or skip the lag.

5. **Pricing, rate curves and reputation.** Verify the 12000¢ fee is fixed by `SPECIALISTS` and charged once to `professional_fees`, that reliability is 0.82 with 0.10 bias rather than caller-controlled, and that `briefQuality = clamp(0.6 + length/200, 0.5, 1)` bounds the reply improvement. Check the conflict flag is persisted and read, and that no brief or argument can mint cash or inflate accuracy beyond the published model.

6. **Quality of service and enabling-tool gates.** Verify `MIN_BRIEF_CHARS = 12`, `nutrition` topic scope and out-of-scope `VALIDATION_ERROR` are enforced by `requestConsultation`. Check that the conflict of interest is surfaced before the agent accepts `treat` or `change_plan`, that any ration change respects feed inventory and enabled tools, and that a caller-supplied diagnosis cannot bypass those gates.

7. **Cancellation, penalties and failure modes.** Verify an out-of-scope topic returns `VALIDATION_ERROR` with no charge, budget exhaustion and a short brief reject with no charge, and that no nutritionist path mints cash or crashes the harness. Check low confidence or the declared conflict yields `seek_second_opinion` rather than a confident product recommendation, and that a failed or cancelled consult is recoverable with no early reply.

8. **Interaction with fields, herds, machines and staff.** Verify the advice path reaches real herd and feed state: a `treat` or `change_plan` suggestion must lead to an actual ration/feed action that changes FCR or mineral balance, `investigate` to a feed test, and only those actions change state. Check `assessCopperRisk` gates any copper-supplement advice against a real safety threshold, and that the nutritionist stays distinct from the vet and agronomist specialists.

9. **Settlement and ledger/NAV.** Verify `postLedgerEntry` debits `professional_fees` 12000¢ exactly once per consult and does not charge again when the reply arrives, that a ration change triggered by the advice posts its own feed costs once, and that `scoreFarmRun` counts them in NAV. Check the consult record, reply and expense survive the next tick and the year boundary.

10. **Standing and reputation consequences.** Verify counterparty standing is persisted state read and updated by the consultation, that reliability 0.82/0.10 bias is applied consistently, and that the conflict flag is durable and observable rather than caller-supplied. Check the `consult.reliability` stream reflects the recorded accuracy and that a second opinion path exists when the conflict is disclosed.

11. **Observation and the next enabling tool.** Verify `buildObservation` and `runTick` disclose the pending consult, reply day, budget used, brief quality, conflict flag and the `CONSULT_REPLY_READY` notice. Check the suggestion is one of `investigate`, `treat`, `change_plan`, `seek_second_opinion`, `no_action`, that low confidence or conflict drives `seek_second_opinion`, and that the observation names the concrete next feed action rather than leaving hidden state.

12. **Ration, FCR, phase-feed and copper-safety substance.** Verify the advice domain is real: FCR and phase-feed changes move persisted production state, mineral balancing reaches feed composition, and copper-safety advice is checked through `assessCopperRisk` so a conflicted recommendation cannot create a toxic ration. Check the 0.82 reliability and 0.10 bias are applied to this substance, not just to a generic reply string.

13. **Profit, invariants and repeatability.** Reconcile a fixed-seed 365-day season through consult fee, reply, ration changes, FCR/production outcome and NAV, then repeat to prove budget limits, conflict flag and standing persist. Prove guard paths fail safely (out-of-scope brief, exhausted budget, conflict without second opinion, unsafe copper advice, 0% cash) and report technical support and economic viability separately; neither the 12000¢ fee nor one seed establishes this specialist's profitability.

## 4. Verify reality against intent in the codebase

Re-derive reality from current code. Start at `TOOL_REGISTRY`, follow `providerVisibleTools`/`exportToolSchemas`, `availableToolsForState`, `validateToolArgs`/`normalizeToolArgKeys`, and `invokeTool`, then trace handler → engine mutation → scheduler/Night → observation → ledger/scoring → invariants. Search for callers of every named helper. Check success and rejection/rollback paths, duplicate registrations, schema parity, caller-controlled economics, units and integer quantities, ID uniqueness, phase/horizon boundaries, and persistence across a tick. Use the current owner of a split or moved symbol rather than assuming an older aggregate file still contains it.

Specifically verify:

- `src/farmbench/engine/consultation.ts#SPECIALISTS`, `src/farmbench/engine/consultation.ts#SPECIALIST_TOPICS`, `src/farmbench/engine/consultation.ts#requestConsultation`, `src/farmbench/engine/consultation.ts#advanceConsultationNight`, `src/farmbench/engine/consultation.ts#MAX_CONSULTS_PER_SPECIALIST` — that the nutritionist's 12000¢/2d/.82/.10/conflict/nutrition profile, brief gate and reply scheduling are live.
- `src/farmbench/tools/registry/consultation.ts#consultationToolEntries`, `src/farmbench/tools/registry.ts#exportToolSchemas` — that the consult tool is exposed once with a complete schema and a provider-visible action set.
- `src/farmbench/engine/livestock-nutrition.ts#assessCopperRisk` — that copper-safety advice is checked against a real risk model rather than accepted from the reply text.
- `src/farmbench/engine/reputation.ts#COUNTERPARTY`, `src/farmbench/engine/observe.ts#buildObservation` — that standing persists, the conflict flag is durable, and the `CONSULT_REPLY_READY` notice and suggestion are observable.
- `src/farmbench/engine/tick.ts#runTick`, `src/farmbench/engine/ledger.ts#postLedgerEntry`, `src/farmbench/engine/scoring.ts#scoreFarmRun`, `src/farmbench/engine/state/invariants.ts#assertStateInvariants` — that the consult, reply, fee, ration change and standing survive the next tick and the year boundary.

## 5. Scope guardrails

Keep scope focused on the `nutritionist` specialist and the systems that make it work. Audit herds, feed, minerals, copper safety, staff and markets only where a nutritionist consultation or its triggered action directly depends on them (ration state, FCR, safety gate, fees, standing). Advice and real ration changes are distinct products — confirm both or report the gap, and keep the nutritionist distinct from the vet and agronomist. If a mechanic is documented but advisory-only or unwired, finding and documenting that gap is the point of the audit, not a failure of the prompt.

## 6. Deliverables

Use one overall verdict: **Fully functional**, **Partially functional**, **Not functional**, or **Not verifiable**. Give separate technical-support and economic results. A source-only audit may establish a defect or an impossibility, but must not claim runtime success.

Write results to `prompt_results/entity-readiness/contractors/nutritionist/` under `prompt_results/`, never to an earlier audit folder. Include a `README.md` index, one document per section-3 stage, `findings-and-fixes.md`, and `verification.md`. Each stage needs an evidence matrix and the complete trace above. Rank findings as Critical (core-loop blocker, state corruption, harness crash or money mint), High (advertised capability dead, materially misleading, economically exploitable or major compliance gap), Medium (partial mechanic, hidden state or material agent friction), or Low (localized schema/document/helper drift). Every finding needs an exact file/symbol fix and a proposed positive and negative regression scenario. Do not modify source, tests, catalogs, configuration or `lat.md/` during the audit.

Run one prompt at a time so results do not overwrite one another or the generic, v1–v6, environmental, sales, testing or extra-readiness audits.

## Current implementation notes (post-remediation)

New/renamed symbols: `src/farmbench/engine/reputation.ts#REPUTATION_TRUSTED_MIN_SCORE` is newly exported and drives the persisted trusted-standing band used by contractor counterparties. `src/farmbench/engine/livestock-constants.ts#WELFARE_MINIMUM_STANDARD` is the exported ration/welfare floor.
Changed files: `src/farmbench/engine/reputation.ts`, `src/farmbench/engine/consultation.ts`, `src/farmbench/tools/registry/machinery/hire-contractor.ts`, `src/farmbench/engine/coop-system.ts`, `src/farmbench/engine/machinery.ts`
Resolved (verified in current source; do not re-report as open):
- S-02 is resolved: consultation.ts#cancelConsultation applies -1 for nutritionist, mirroring the request-side +1.
- NUT-05 is resolved in part: the copper gate is live and enforced at ration application.
Remaining caveat: S-01, S-03 and S-04 remain Medium; no runtime probe was performed.
