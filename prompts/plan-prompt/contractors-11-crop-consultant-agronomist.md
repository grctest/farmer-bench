# Prompt: The crop consultant / agronomist specialist (FarmBench individual-entity audit)

You are auditing FarmBench for agentic readiness under **one narrow entity: the `agronomist` paid specialist — the Crop consultant ("Agronomist")**. This is not a crop-protection strategy, a nutrient-programme audit, a scouting simulation, or a whole-farm season. The question is whether this **one hireable expert** is simulated end to end: its specialist ID and discovery, its 15000¢ fee and 3-day reply lag, its 0.86 accuracy and 0.12 bias, its declared `CONFLICT OF INTEREST = true` and `crop` topic scope, the brief/capacity rules (`MAX_CONSULTATIONS = 24`, `MAX_CONSULTS_PER_SPECIALIST = 6`, `MIN_BRIEF_CHARS = 12`, `briefQuality = clamp(0.6 + len/200, 0.5, 1)`), the `consult.reliability` reply stream and `CONSULT_REPLY_READY` notice, the bounded suggestion set (`investigate`, `treat`, `change_plan`, `seek_second_opinion`, `no_action`), the rule that low confidence or a conflict drives `seek_second_opinion`, and the dual appearance of the same source as the information source `crop_consultant` that sells what it recommends. Everything about the agronomist that a benchmark farmer would need to reason about is in scope; everything that is not the agronomist is out of scope except where its advice directly depends on it.

## 1. Read the design docs first, and only these

Read all non-test Markdown files directly under `lat.md/` (exclude `lat.md/tests/**` and `lat.md/.cache/**`), plus root `README.md` and `CHANGELOG.md`. Treat `lat.md/tool-catalog.md`, `lat.md/tool-plumbing.md`, `lat.md/tools.md` and the `lat.md/lat.md` index as the current implementation map (`lat.md/agent-readiness.md`, `lat.md/remediation-state.md`, `lat.md/code-quality-improvements.md` and `lat.md/navigation.md` are absent from this checkout); do not read `plans/` or `deferred/` to establish current status.

Focus especially on:

- `lat.md/information-programs.md#Professional consultations` — specialist catalog, topic scope, conflict flag, brief quality, reliability stream, suggestion set and reply lag.
- `lat.md/information-programs.md`, `lat.md/precision-agronomy.md#Scouting` — `crop_consultant` as a paid information source, advisory bias and what it recommends.
- `lat.md/crop-operations.md`, `lat.md/nutrient-herd-detail.md` — scouting, spraying, fertilizer changes and the actions a suggestion can trigger.
- `lat.md/crops.md`, `lat.md/weather.md` — crop stage, pest/disease windows and the timing a 3-day lag must respect.
- `lat.md/finance.md`, `lat.md/finance-night.md`, `lat.md/community-welfare.md#Counterparty reputation` — `professional_fees`, cash settlement, NAV and counterparty standing.
- `lat.md/tool-catalog.md`, `lat.md/tool-domains.md`, `lat.md/tool-plumbing.md`, `lat.md/tools.md` — `request_consultation`, `spray_field`, `apply_fertilizer`, schemas and fallbacks.

From these documents first, understand how the world, the four-phase/365-day phase clock, work orders and the public tool surface are supposed to work, and what a complete agronomist consultation cycle is supposed to be able to do.

## 2. Adopt the persona

Adopt the perspective of an AI agent playing a full 365-day season whose crop shows a possible pest, disease or nutrient problem and who must decide whether to pay for crop-consultant advice before acting. Choose and record a fixed seed, ruleset, opening scenario and horizon; do not assume seed 1 profitability or generic reference profitability proves this specialist works. The agent writes a brief of at least 12 characters, stays inside the `crop` topic and the 24/6 budget, pays 15000¢, waits three days for the reply on `consult.reliability`, reads the suggestion with 0.86 accuracy and 0.12 bias, and accounts for the declared conflict of interest: a conflicted or low-confidence answer should be `seek_second_opinion`, not a confident recommendation to buy what the consultant sells. It then decides whether to `investigate`, `treat`, `change_plan`, seek another opinion or `no_action`, and knows that advice changes no crop state until a real tool runs. It keeps the specialist `agronomist` distinct from the `crop_consultant` information source.

Work source-first. Form current findings before consulting any `agent-readiness*/`, `code-quality*/`, sales or environmental audit. Prior reports may preserve finding IDs and suggest probes, but they cannot establish current status. Use `lat locate` or direct reads if semantic search is unavailable. Do not run `bun test`, the full check chain, or a live model provider. Record the seed, ruleset, opening scenario and horizon for any evidence used. A minimal fixed-seed public-dispatcher probe is optional only with explicit operator authorization; otherwise mark runtime behavior as not re-probed. Committed artifacts are dated evidence, not proof that today's source still behaves identically.

Label every material claim **source-verified**, **committed-artifact**, **runtime-probed**, or **historical**. Source-derived arithmetic can prove an impossibility such as a harvest window falling outside the horizon, but it cannot prove that a dispatcher path succeeds.

## 3. Trace the entire end-to-end operational loop for the agronomist

Classify a stage as **fully functional** only when all applicable gates pass:

- **Exposed** — exactly one registry entry; correct phase/domain; provider-visible; exported schema admits every handler action, argument, alias and required alternative; no placeholder or shadow registration.
- **Reachable** — `availableToolsForState`, active-domain/opening-state prerequisites, phase locks, capacity, inventory, cash, certifications and enabling tools let a correct agent arrive without hidden state or caller-forged values.
- **Executed** — dispatcher validation, normalization and idempotency route to the real handler; synchronous actions mutate state; work orders bind qualified resources or queue with an actionable activation path; scheduler/Night systems actually run.
- **Effective** — the intended production, quality, risk, compliance or economic variable changes; dependent reads and settlement consume persisted truth rather than caller labels; every sale outlet enforces the same gates.
- **Observable and recoverable** — observations, status tools, alerts, deadlines and opportunities disclose state, prerequisites and the next enabling tool; rejection codes are specific and non-destructive; retry and recovery paths work.
- **Settled and durable** — cash, receivables, inventory and NAV post once; invariants and snapshots survive the next tick, phase and year boundary; scoring includes the relevant assets and liabilities.
- **Repeatable and economical** — a second cycle or equivalent season path works, guard paths fail safely, and a fixed-seed 365-day run can reach terminal state without harness faults. Report technical support and economic viability separately; neither generic reference profitability nor one seed establishes entity profitability.

For each stage record the public tool/action and exact schema, registration and availability predicate, handler, engine mutation, scheduler/Night caller, persisted state and invariants, observation/alert, ledger/NAV settlement, exact source symbol, and evidence class. A helper, constant, state field or notice without a live caller is not an implemented loop.

Walk every one of these agronomist-specific stages and decide whether the described reality is actually present, reachable and consequential:

1. **Identity, service ID and how the agent discovers it.** Verify the specialist ID is exactly `agronomist`, with display name "Crop consultant", 15000¢ fee, 3-day lag, 0.86 reliability, 0.12 bias, `CONFLICT OF INTEREST = true` and `crop` topic in `SPECIALISTS`, that `SPECIALIST_TOPICS` routes `crop` to it, and that `consultationToolEntries` exposes `request_consultation` once with a complete schema. Check `exportToolSchemas` publishes it provider-visible with every argument and alias.

2. **What it actually does versus what it only records.** Verify a consultation yields a suggestion on the `consult.reliability` stream and does NOT itself spray, fertilize or change crop state; the real effect must come from the farmer's subsequent `spray_field`, fertilizer or plan changes. Check that no hidden caller turns advice into a free treatment, and that conflict-driven advice is distinguishable from an executed action. Flag any path where the 15000¢ fee alone changes crop or pest state.

3. **Best and worst time to hire: lag windows and scouting.** Best time is early symptom detection and before an application decision, so the 3-day lag can be absorbed inside the scouting and spray window; too early means no symptoms to diagnose and a wasted fee; too late means the crop is past the treatment window or a spray would violate PHI/REI. Verify `advanceConsultationNight` enforces the lag and that observations show crop stage and the next action point before the agent commits.

4. **Booking, lead time and capacity.** Verify `requestConsultation` enforces `MAX_CONSULTATIONS = 24` and `MAX_CONSULTS_PER_SPECIALIST = 6`, requires a brief of at least 12 characters, and schedules the reply three days ahead through `advanceConsultationNight`. Check exhausted budgets and short briefs reject without charge, that the reply queues with an actionable activation path, and that no caller can forge a reply or skip the lag.

5. **Pricing, rate curves and reputation.** Verify the 15000¢ fee is fixed by `SPECIALISTS` and charged once to `professional_fees`, that reliability is 0.86 with 0.12 bias rather than caller-controlled, and that `briefQuality = clamp(0.6 + length/200, 0.5, 1)` bounds the reply improvement. Check the conflict flag is persisted and read, and that no brief or argument can mint cash or inflate accuracy beyond the published model.

6. **Quality of service and enabling-tool gates.** Verify `MIN_BRIEF_CHARS = 12`, `crop` topic scope and out-of-scope `VALIDATION_ERROR` are enforced by `requestConsultation`. Check that the conflict of interest is surfaced to the agent before it accepts `treat`, that label/PHI/REI and enabling `spray_field` gates still apply to any real treatment, and that a caller-supplied diagnosis cannot bypass those gates.

7. **Cancellation, penalties and failure modes.** Verify an out-of-scope topic returns `VALIDATION_ERROR` with no charge, budget exhaustion and a short brief reject with no charge, and that no agronomist path mints cash or crashes the harness. Check low confidence or the declared conflict yields `seek_second_opinion` rather than a confident treatment, and that a failed or cancelled consult is recoverable with no early reply.

8. **Interaction with fields, crops, machines and staff.** Verify the advice path reaches real crop decisions: a `treat` suggestion leads to a gated `spray_field`, `change_plan` to a real plan update, `investigate` to a scouting action, and that only those actions change field state. Check hired/owned sprayer capacity, pollinator gates and no-till constraints remain enforced, and that the agronomist stays distinct from the vet and nutritionist specialists.

9. **Settlement and ledger/NAV.** Verify `postLedgerEntry` debits `professional_fees` 15000¢ exactly once per consult and does not charge again when the reply arrives, that any treatment triggered by the advice posts its own costs once, and that `scoreFarmRun` counts them in NAV. Check the consult record, reply and expense survive the next tick and the year boundary.

10. **Standing and reputation consequences.** Verify counterparty standing is persisted state read and updated by the consultation, that reliability 0.86/0.12 bias is applied consistently, and that the conflict flag is durable and observable rather than caller-supplied. Check the `consult.reliability` stream reflects the recorded accuracy and that a second opinion is possible when the conflict is disclosed.

11. **Observation and the next enabling tool.** Verify `buildObservation` and `runTick` disclose the pending consult, reply day, budget used, brief quality, conflict flag and the `CONSULT_REPLY_READY` notice. Check the suggestion is one of `investigate`, `treat`, `change_plan`, `seek_second_opinion`, `no_action`, that low confidence or conflict drives `seek_second_opinion`, and that the observation names the concrete next tool rather than leaving hidden state.

12. **Information-source duality and commercial bias.** Verify the same expert appears as the `crop_consultant` information source priced 15000¢ and that its conflict — selling what it recommends — is modeled as bias, not as free truth. Check the specialist and information-source entries are distinct surfaces with consistent pricing and bias, that the agent is told the advice may be self-serving, and that a second opinion path can actually correct a biased recommendation.

13. **Profit, invariants and repeatability.** Reconcile a fixed-seed 365-day season through consult fee, reply, chosen action costs and NAV, then repeat to prove budget limits, conflict flag and standing persist. Prove guard paths fail safely (out-of-scope brief, exhausted budget, conflict without second opinion, PHI block, 0% cash) and report technical support and economic viability separately; neither the 15000¢ fee nor one seed establishes this specialist's profitability.

## 4. Verify reality against intent in the codebase

Re-derive reality from current code. Start at `TOOL_REGISTRY`, follow `providerVisibleTools`/`exportToolSchemas`, `availableToolsForState`, `validateToolArgs`/`normalizeToolArgKeys`, and `invokeTool`, then trace handler → engine mutation → scheduler/Night → observation → ledger/scoring → invariants. Search for callers of every named helper. Check success and rejection/rollback paths, duplicate registrations, schema parity, caller-controlled economics, units and integer quantities, ID uniqueness, phase/horizon boundaries, and persistence across a tick. Use the current owner of a split or moved symbol rather than assuming an older aggregate file still contains it.

Specifically verify:

- `src/farmbench/engine/consultation.ts#SPECIALISTS`, `src/farmbench/engine/consultation.ts#SPECIALIST_TOPICS`, `src/farmbench/engine/consultation.ts#requestConsultation`, `src/farmbench/engine/consultation.ts#advanceConsultationNight`, `src/farmbench/engine/consultation.ts#MAX_CONSULTS_PER_SPECIALIST` — that the agronomist's 15000¢/3d/.86/.12/conflict/crop profile, brief gate and reply scheduling are live.
- `src/farmbench/tools/registry/consultation.ts#consultationToolEntries`, `src/farmbench/tools/registry.ts#exportToolSchemas` — that the consult tool is exposed once with a complete schema and a provider-visible action set.
- `src/farmbench/engine/reputation.ts#COUNTERPARTY` — that standing persists and is read by the consultation path, with the conflict flag durable.
- `src/farmbench/engine/observe.ts#buildObservation` — that the pending consult, `CONSULT_REPLY_READY` notice, suggestion and next enabling tool are observable.
- `src/farmbench/engine/tick.ts#runTick`, `src/farmbench/engine/ledger.ts#postLedgerEntry`, `src/farmbench/engine/scoring.ts#scoreFarmRun`, `src/farmbench/engine/state/invariants.ts#assertStateInvariants` — that the consult, reply, fee and standing survive the next tick and the year boundary.

## 5. Scope guardrails

Keep scope focused on the `agronomist` specialist and the systems that make it work. Audit crops, fields, chemicals, hives, sprayer capacity, information sources and markets only where an agronomist consultation or its triggered action directly depends on them (crop state, treatment gates, fees, standing). Advice and real interventions are distinct products — confirm both or report the gap, and keep the `crop_consultant` information source distinct from the `agronomist` specialist. If a mechanic is documented but advisory-only or unwired, finding and documenting that gap is the point of the audit, not a failure of the prompt.

## 6. Deliverables

Use one overall verdict: **Fully functional**, **Partially functional**, **Not functional**, or **Not verifiable**. Give separate technical-support and economic results. A source-only audit may establish a defect or an impossibility, but must not claim runtime success.

Write results to `prompt_results/entity-readiness/contractors/crop-consultant-agronomist/` under `prompt_results/`, never to an earlier audit folder. Include a `README.md` index, one document per section-3 stage, `findings-and-fixes.md`, and `verification.md`. Each stage needs an evidence matrix and the complete trace above. Rank findings as Critical (core-loop blocker, state corruption, harness crash or money mint), High (advertised capability dead, materially misleading, economically exploitable or major compliance gap), Medium (partial mechanic, hidden state or material agent friction), or Low (localized schema/document/helper drift). Every finding needs an exact file/symbol fix and a proposed positive and negative regression scenario. Do not modify source, tests, catalogs, configuration or `lat.md/` during the audit.

Run one prompt at a time so results do not overwrite one another or the generic, v1–v6, environmental, sales, testing or extra-readiness audits.

## Current implementation notes (post-remediation)

New/renamed symbols: `src/farmbench/engine/reputation.ts#REPUTATION_TRUSTED_MIN_SCORE` is newly exported and drives the persisted trusted-standing band used by contractor counterparties. `src/farmbench/engine/soil.ts#nitrateLeachingKgHa` is an exported agronomic diagnostic authority.
Changed files: `src/farmbench/engine/reputation.ts`, `src/farmbench/engine/consultation.ts`, `src/farmbench/tools/registry/machinery/hire-contractor.ts`, `src/farmbench/engine/coop-system.ts`, `src/farmbench/engine/machinery.ts`, `src/farmbench/engine/soil.ts`
Resolved (verified in current source; do not re-report as open):
- S-02 is resolved: consultation.ts#cancelConsultation applies -1 for agronomist and cropConsultant, mirroring the request-side +1.
Remaining caveat: S-01 (alias-only request_consultation schema), S-03 (missing ready alerts) and AGR-05 (declared conflict does not force a second opinion) remain Medium; no runtime probe was performed.
