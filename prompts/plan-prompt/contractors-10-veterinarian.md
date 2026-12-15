# Prompt: The veterinarian specialist (FarmBench individual-entity audit)

You are auditing FarmBench for agentic readiness under **one narrow entity: the `vet` paid specialist — the Veterinarian**. This is not a herd-health strategy, a livestock-management simulation, a drug-programme audit, or a whole-farm season. The question is whether this **one hireable expert** is simulated end to end: its specialist ID and discovery, its 25000¢ fee and 2-day reply lag, its 0.90 accuracy and 0.04 bias with no conflict of interest, its `health` topic scope, the brief/capacity rules (`MAX_CONSULTATIONS = 24`, `MAX_CONSULTS_PER_SPECIALIST = 6`, `MIN_BRIEF_CHARS = 12`, `briefQuality = clamp(0.6 + len/200, 0.5, 1)`), the `consult.reliability` reply stream and `CONSULT_REPLY_READY` notice, the bounded suggestion set (`investigate`, `treat`, `change_plan`, `seek_second_opinion`, `no_action`), and the crucial distinction between advice and the real herd procedures: `call_vet` at an 8000¢ base fee (+10 health, clears disease/quarantine, refuses a healthy herd), `pregnancy_check` 1500¢, `assist_birth` 12000¢, `euthanasia` 15000¢ + 2500¢/head, routine dehorn/castrate/tag/hoof-trim/dental fees, preventive diagnostics, sync protocols and embryo transfer, all under `VET_SCRIPT_REQUIRED` and `COUNTERPARTY.vet` standing. Everything about the veterinarian that a benchmark farmer would need to reason about is in scope; everything that is not the vet is out of scope except where a vet action directly depends on it.

## 1. Read the design docs first, and only these

Read all non-test Markdown files directly under `lat.md/` (exclude `lat.md/tests/**` and `lat.md/.cache/**`), plus root `README.md` and `CHANGELOG.md`. Treat `lat.md/tool-catalog.md`, `lat.md/tool-plumbing.md`, `lat.md/tools.md` and the `lat.md/lat.md` index as the current implementation map (`lat.md/agent-readiness.md`, `lat.md/remediation-state.md`, `lat.md/code-quality-improvements.md` and `lat.md/navigation.md` are absent from this checkout); do not read `plans/` or `deferred/` to establish current status.

Focus especially on:

- `lat.md/information-programs.md#Professional consultations` — specialist catalog, topic scope, brief quality, reliability stream, suggestion set and reply lag.
- `lat.md/livestock.md`, `lat.md/livestock-systems.md#Disease and health` — disease, quarantine, health score and the `call_vet` procedure.
- `lat.md/livestock-systems.md#Nutrition and growth` — diagnostics, rations and copper-safety advice where they intersect herd health.
- `lat.md/community-welfare.md#Animal care`, `lat.md/scheduler.md`, `lat.md/simulation.md` — care tasks, `VET_SCRIPT_REQUIRED`, work orders and Night activation.
- `lat.md/community-welfare.md#Counterparty reputation`, `lat.md/finance.md`, `lat.md/finance-night.md` — `COUNTERPARTY.vet`, `professional_fees`, cash settlement and NAV.
- `lat.md/tool-catalog.md`, `lat.md/tool-domains.md`, `lat.md/tool-plumbing.md`, `lat.md/tools.md` — `request_consultation`, `call_vet`, procedures, schemas and fallbacks.

From these documents first, understand how the world, the four-phase/365-day phase clock, work orders and the public tool surface are supposed to work, and what a complete veterinarian consultation-and-procedure cycle is supposed to be able to do.

## 2. Adopt the persona

Adopt the perspective of an AI agent playing a full 365-day season with a herd whose health is declining and who must decide when to pay for a vet consultation and when to pay for a real procedure. Choose and record a fixed seed, ruleset, opening scenario and horizon; do not assume seed 1 profitability or generic reference profitability proves this specialist works. The agent writes a brief of at least 12 characters, stays inside the `health` topic and the 24-consultation/6-per-specialist budget, pays 25000¢, waits two days for the reply on `consult.reliability`, reads the suggestion (`investigate`, `treat`, `change_plan`, `seek_second_opinion`, `no_action`) with 0.90 accuracy and 0.04 bias, and then decides whether to act: `call_vet` at 8000¢ flat, a pregnancy check, an assisted birth, euthanasia with per-head fees, routine care or a preventive/reproductive programme. It understands that advice does not heal a herd, that `VET_SCRIPT_REQUIRED` gates controlled actions, and that `COUNTERPARTY.vet` standing tracks the relationship.

Work source-first. Form current findings before consulting any `agent-readiness*/`, `code-quality*/`, sales or environmental audit. Prior reports may preserve finding IDs and suggest probes, but they cannot establish current status. Use `lat locate` or direct reads if semantic search is unavailable. Do not run `bun test`, the full check chain, or a live model provider. Record the seed, ruleset, opening scenario and horizon for any evidence used. A minimal fixed-seed public-dispatcher probe is optional only with explicit operator authorization; otherwise mark runtime behavior as not re-probed. Committed artifacts are dated evidence, not proof that today's source still behaves identically.

Label every material claim **source-verified**, **committed-artifact**, **runtime-probed**, or **historical**. Source-derived arithmetic can prove an impossibility such as a harvest window falling outside the horizon, but it cannot prove that a dispatcher path succeeds.

## 3. Trace the entire end-to-end operational loop for the veterinarian

Classify a stage as **fully functional** only when all applicable gates pass:

- **Exposed** — exactly one registry entry; correct phase/domain; provider-visible; exported schema admits every handler action, argument, alias and required alternative; no placeholder or shadow registration.
- **Reachable** — `availableToolsForState`, active-domain/opening-state prerequisites, phase locks, capacity, inventory, cash, certifications and enabling tools let a correct agent arrive without hidden state or caller-forged values.
- **Executed** — dispatcher validation, normalization and idempotency route to the real handler; synchronous actions mutate state; work orders bind qualified resources or queue with an actionable activation path; scheduler/Night systems actually run.
- **Effective** — the intended production, quality, risk, compliance or economic variable changes; dependent reads and settlement consume persisted truth rather than caller labels; every sale outlet enforces the same gates.
- **Observable and recoverable** — observations, status tools, alerts, deadlines and opportunities disclose state, prerequisites and the next enabling tool; rejection codes are specific and non-destructive; retry and recovery paths work.
- **Settled and durable** — cash, receivables, inventory and NAV post once; invariants and snapshots survive the next tick, phase and year boundary; scoring includes the relevant assets and liabilities.
- **Repeatable and economical** — a second cycle or equivalent season path works, guard paths fail safely, and a fixed-seed 365-day run can reach terminal state without harness faults. Report technical support and economic viability separately; neither generic reference profitability nor one seed establishes entity profitability.

For each stage record the public tool/action and exact schema, registration and availability predicate, handler, engine mutation, scheduler/Night caller, persisted state and invariants, observation/alert, ledger/NAV settlement, exact source symbol, and evidence class. A helper, constant, state field or notice without a live caller is not an implemented loop.

Walk every one of these vet-specific stages and decide whether the described reality is actually present, reachable and consequential:

1. **Identity, service ID and how the agent discovers it.** Verify the specialist ID is exactly `vet`, that `SPECIALISTS` carries the display name, 25000¢ fee, 2-day lag, 0.90 reliability, 0.04 bias, no conflict flag and `health` topic, that `SPECIALIST_TOPICS` routes `health` to it, and that `consultationToolEntries` exposes `request_consultation` once with a complete schema. Check the schema admits the specialist choice, brief, topic and any alias, and that `exportToolSchemas` publishes it provider-visible.

2. **What it actually does versus what it only records.** Verify a vet consultation produces a suggestion on the `consult.reliability` stream — advice, not a healed herd — and that the real health change comes only from `call_vet` and the procedure actions. Check that `callVetLivestock` applies +10 health, clears disease and quarantine, and refuses a healthy herd, and that a consultation cannot silently substitute for a procedure or a procedure silently produce advice. Flag any path where paying 25000¢ changes herd health without a real action.

3. **Best and worst time to hire: lag windows and escalation.** Best time is at the first health decline, quarantine event or before a planned procedure when the 2-day lag can be absorbed; too early means consulting a healthy herd that `call_vet` refuses and a wasted fee; too late means the disease is entrenched and the two-day reply arrives after the loss. Verify the lag is enforced by `advanceConsultationNight` and that the agent can see herd trajectory and the next decision point before committing.

4. **Booking, lead time and capacity.** Verify `requestConsultation` enforces `MAX_CONSULTATIONS = 24` and `MAX_CONSULTS_PER_SPECIALIST = 6`, requires a brief of at least 12 characters, and schedules the reply two days ahead through `advanceConsultationNight`. Check that exhausted budgets reject specifically without charging, that the reply is queued with an actionable activation path, and that no caller can forge a reply or bypass the lag.

5. **Pricing, rate curves and reputation.** Verify the 25000¢ fee is fixed by `SPECIALISTS` and charged once to `professional_fees`, that reliability is 0.90 with a 0.04 bias rather than caller-controlled, and that `briefQuality = clamp(0.6 + length/200, 0.5, 1)` affects the reply only within documented bounds. Check `COUNTERPARTY.vet` standing is read from persisted state, and that no brief length or argument can create cash or inflate accuracy beyond the published model.

6. **Quality of service and enabling-tool gates.** Verify `MIN_BRIEF_CHARS = 12`, the `health` topic scope and out-of-scope `VALIDATION_ERROR` are enforced by `requestConsultation`. Check `VET_SCRIPT_REQUIRED` gates the actions that need a script, that `callVetLivestock` refuses a healthy herd, and that `CARE_TASK_SPECS` routine procedures are qualified and debt-free rather than free actions.

7. **Cancellation, penalties and failure modes.** Verify an out-of-scope topic returns `VALIDATION_ERROR` without a charge, budget exhaustion and a too-short brief reject without a charge, and that no vet path mints cash or crashes the harness. Check the vet has no conflict of interest, so low confidence should produce `seek_second_opinion` rather than a conflict-driven redirect; confirm a failed or cancelled consult is recoverable and that no reply is delivered early.

8. **Interaction with fields, herds, machines and staff.** Verify the consultation and procedures reach real herd state: `callVetLivestock` clears disease/quarantine and adds health, care tasks change animal state, and routine dehorn/castrate/tag/hoof-trim/dental work is bound to qualified staff and tools. Check that a herd procedure is distinct from crop-field work and that `COUNTERPARTY.vet` standing, not a caller label, governs the relationship.

9. **Settlement and ledger/NAV.** Verify `postLedgerEntry` debits `professional_fees` 25000¢ for the consult and posts procedure fees (8000¢ call, 1500¢ pregnancy check, 12000¢ assist birth, 15000¢ + 2500¢/head euthanasia, routine-care fees) exactly once each, that no second charge occurs when the reply arrives, and that `scoreFarmRun` counts them in NAV. Check the herd-state change and fees survive the next tick and the year boundary.

10. **Standing and reputation consequences.** Verify `COUNTERPARTY.vet` is real persisted state that the consultation and procedures read and update, that reliability 0.90/0.04 bias is applied consistently to the suggestion, and that a damaged or trusted relationship is observable. Check that reputation cannot be caller-supplied and that the `consult.reliability` stream reflects the specialist's recorded accuracy.

11. **Observation and the next enabling tool.** Verify `buildObservation` and `runTick` disclose the pending consult, its reply day, the 24/6 budget used, the brief quality, the suggestion and the `CONSULT_REPLY_READY` notice. Check the suggestion is one of `investigate`, `treat`, `change_plan`, `seek_second_opinion`, `no_action`, that low confidence or a conflict drives `seek_second_opinion`, and that the observation names the concrete next tool (`call_vet`, a care task or a diagnostic).

12. **Preventive, diagnostic and reproductive economics.** Verify preventive diagnostics are priced and effective (`vaccinate` 2500¢, `preg_check` 1800¢, `lameness_score` 900¢, `fec` 1200¢, `scc` 800¢), that sync protocols span 26000–38000¢ and embryo transfer is 250000¢, and that each is a real action with a persisted outcome rather than a catalog price with no caller. Check these are distinct from the `call_vet` fee and from the consultation fee.

13. **Profit, invariants and repeatability.** Reconcile a fixed-seed 365-day season through consult fee, reply, chosen procedure fees, health/disease state and NAV, then repeat to prove budget limits and `COUNTERPARTY.vet` standing persist. Prove guard paths fail safely (healthy-herd refusal, out-of-scope brief, exhausted budget, missing script, 0% cash) and report technical support and economic viability separately; neither the 25000¢ fee nor one seed establishes this specialist's profitability.

## 4. Verify reality against intent in the codebase

Re-derive reality from current code. Start at `TOOL_REGISTRY`, follow `providerVisibleTools`/`exportToolSchemas`, `availableToolsForState`, `validateToolArgs`/`normalizeToolArgKeys`, and `invokeTool`, then trace handler → engine mutation → scheduler/Night → observation → ledger/scoring → invariants. Search for callers of every named helper. Check success and rejection/rollback paths, duplicate registrations, schema parity, caller-controlled economics, units and integer quantities, ID uniqueness, phase/horizon boundaries, and persistence across a tick. Use the current owner of a split or moved symbol rather than assuming an older aggregate file still contains it.

Specifically verify:

- `src/farmbench/engine/consultation.ts#SPECIALISTS`, `src/farmbench/engine/consultation.ts#SPECIALIST_TOPICS`, `src/farmbench/engine/consultation.ts#requestConsultation`, `src/farmbench/engine/consultation.ts#advanceConsultationNight`, `src/farmbench/engine/consultation.ts#MAX_CONSULTS_PER_SPECIALIST` — that the vet's 25000¢/2d/.90/.04/health profile, brief gate and reply scheduling are live.
- `src/farmbench/tools/registry/consultation.ts#consultationToolEntries`, `src/farmbench/tools/registry.ts#exportToolSchemas` — that the consult tool is exposed once with a complete schema and a provider-visible action set.
- `src/farmbench/engine/reputation.ts#COUNTERPARTY`, `src/farmbench/engine/livestock/call-vet.ts#callVetLivestock`, `src/farmbench/tools/livestock/registry-livestock-husbandry.ts#callVetLivestock` — that vet standing persists and +10 health, disease/quarantine clearing and healthy-herd refusal are real. **Do not delete the first citation:** a dedicated `src/farmbench/engine/livestock/call-vet.ts` may or may not be present in the current tree — verify it directly rather than trusting this premise. Where it is absent, record a missing vet-engine module finding and point to the module-private `callVetLivestock` in `src/farmbench/tools/livestock/registry-livestock-husbandry.ts` (wired as `call_vet`) as the implemented handler. Where it is present, verify that the exported 8000¢ fee, standing check and `clearHerdDisease` effect are actually consumed by the registry handler and record a wiring finding if they are not.
- `src/farmbench/engine/care.ts#CARE_TASK_SPECS`, `src/farmbench/engine/livestock-nutrition.ts#assessCopperRisk` — that routine care and mineral-safety advice are real callers where the vet's advice points to them.
- `src/farmbench/engine/tick.ts#runTick`, `src/farmbench/engine/observe.ts#buildObservation`, `src/farmbench/engine/ledger.ts#postLedgerEntry`, `src/farmbench/engine/scoring.ts#scoreFarmRun`, `src/farmbench/engine/state/invariants.ts#assertStateInvariants` — that the consult, reply, procedure, fees and standing survive the next tick and the year boundary.

## 5. Scope guardrails

Keep scope focused on the `vet` specialist and the systems that make it work. Audit herds, disease, care tasks, staff, nutrition and markets only where a vet consultation or procedure directly depends on them (health state, script gate, fees, standing). Workers are working capacity only; there is no home or off-duty simulation. Advice and real procedures are distinct products — confirm both or report the gap. If a mechanic is documented but advisory-only or unwired, finding and documenting that gap is the point of the audit, not a failure of the prompt.

## 6. Deliverables

Use one overall verdict: **Fully functional**, **Partially functional**, **Not functional**, or **Not verifiable**. Give separate technical-support and economic results. A source-only audit may establish a defect or an impossibility, but must not claim runtime success.

Write results to `prompt_results/entity-readiness/contractors/veterinarian/` under `prompt_results/`, never to an earlier audit folder. Include a `README.md` index, one document per section-3 stage, `findings-and-fixes.md`, and `verification.md`. Each stage needs an evidence matrix and the complete trace above. Rank findings as Critical (core-loop blocker, state corruption, harness crash or money mint), High (advertised capability dead, materially misleading, economically exploitable or major compliance gap), Medium (partial mechanic, hidden state or material agent friction), or Low (localized schema/document/helper drift). Every finding needs an exact file/symbol fix and a proposed positive and negative regression scenario. Do not modify source, tests, catalogs, configuration or `lat.md/` during the audit.

Run one prompt at a time so results do not overwrite one another or the generic, v1–v6, environmental, sales, testing or extra-readiness audits.

## Current implementation notes (post-remediation)

New/renamed symbols: `src/farmbench/engine/reputation.ts#REPUTATION_TRUSTED_MIN_SCORE` is newly exported and drives the persisted trusted-standing band used by contractor counterparties. `src/farmbench/engine/livestock-sale-gate.ts#procedureAdjustedSaleCents` and `src/farmbench/engine/livestock-constants.ts#WELFARE_MINIMUM_STANDARD` are exported vet-procedure authorities.
Changed files: `src/farmbench/engine/reputation.ts`, `src/farmbench/engine/consultation.ts`, `src/farmbench/tools/registry/machinery/hire-contractor.ts`, `src/farmbench/engine/coop-system.ts`, `src/farmbench/engine/machinery.ts`, `src/farmbench/engine/livestock-sale-gate.ts`
Resolved (verified in current source; do not re-report as open):
- S-02 is resolved: consultation.ts#cancelConsultation applies -1 for vet, mirroring the +1 granted at request.
- VET-05 and VET-06 are resolved: the vet-engine module owns the procedure contract and is wired into the public call_vet handler.
Remaining caveat: S-03 (no ready-reply advisory alert for most specialists) and S-04 (silent forfeiture on cancel) remain Medium; no runtime probe was performed.
