# Prompt: The union representative (FarmBench individual-entity audit)

You are auditing FarmBench for agentic readiness under **one narrow entity: the `union_rep` paid specialist**. This is not the whole consultation system, a labour-management persona, a wage-negotiation simulation, or a general workforce review. The question is whether this **one provider** is simulated end to end: its catalog identity, its 5,000¢ fee and fastest 1-day reply lag, its 0.80 accuracy / 0.06 bias, the separate `consult_union_rep` letter tool, the wage and working-condition advice it is supposed to deliver, and what an agent gets when it is too early, too late, or billed twice. Everything about the union rep that a benchmark farmer would need to reason about is in scope; everything else is out of scope except where a consultation directly depends on it.

## 1. Read the design docs first, and only these

Read all non-test Markdown files directly under `lat.md/` (exclude `lat.md/tests/**` and `lat.md/.cache/**`), plus root `README.md` and `CHANGELOG.md`. Treat `lat.md/agent-readiness.md`, `lat.md/remediation-state.md`, `lat.md/code-quality-improvements.md`, `lat.md/tool-catalog.md`, `lat.md/tool-plumbing.md`, `lat.md/tools.md`, and `lat.md/navigation.md` as the current implementation map; do not read `plans/` or `deferred/` to establish current status.

Focus especially on:

- `lat.md/providers.md` — specialist identities, fee schedule, reply lags, accuracy/bias and conflicts of interest.
- `lat.md/machinery-labor.md#Labor` — wage rates, working conditions and labour capacity.
- `lat.md/finance.md`, `lat.md/finance-night.md` — fee settlement, ledger and NAV effects of professional advice.
- `lat.md/information-programs.md` — advice accuracy/bias, freshness and how advice quality is scored.
- `lat.md/season-workflows.md`, `lat.md/scheduler.md` — the 1-day delayed reply and phase clock.
- `lat.md/scoring.md` — what scoring counts from specialist engagements.
- `lat.md/tool-catalog.md`, `lat.md/tool-domains.md`, `lat.md/tool-plumbing.md` — the consultation and letter tools, schemas, availability and fallbacks.

From these documents first, understand how the specialist consultation surface, the four-phase/365-day clock, the 1-day lag and the public tool schemas are supposed to work, and what a complete union-rep engagement is supposed to be able to do.

## 2. Adopt the persona

Adopt the perspective of an AI agent actually playing a full 365-day season through tool calls and hiring the `union_rep` at least once for wage and working-condition advice, using both the general consultation path and the `consult_union_rep` letter tool. Choose and record a fixed seed, ruleset, opening scenario and horizon; do not assume seed 1 profitability or generic reference profitability proves this provider works. The agent reads its labour plan, decides when the cheap 5,000¢ fee and fastest 1-day lag are worth paying, files the request, waits the single night through `advanceConsultationNight`, consumes the advice at 0.80 accuracy / 0.06 bias, and reconciles the debit against cash and NAV. It does not run the farm itself; it buys one professional judgement and checks that the judgement lands and settles.

Work source-first. Form current findings before consulting any `agent-readiness*/`, `code-quality*/`, sales or environmental audit. Prior reports may preserve finding IDs and suggest probes, but they cannot establish current status. Use `lat locate` or direct reads if semantic search is unavailable. Do not run `bun test`, the full check chain, or a live model provider. Record the seed, ruleset, opening scenario and horizon for any evidence used. A minimal fixed-seed public-dispatcher probe is optional only with explicit operator authorization; otherwise mark runtime behavior as not re-probed. Committed artifacts are dated evidence, not proof that today's source still behaves identically.

Label every material claim **source-verified**, **committed-artifact**, **runtime-probed**, or **historical**. Source-derived arithmetic can prove an impossibility such as a harvest window falling outside the horizon, but it cannot prove that a dispatcher path succeeds.

## 3. Trace the entire end-to-end operational loop for the union representative

Classify a stage as **fully functional** only when all applicable gates pass:

- **Exposed** — exactly one registry entry; correct phase/domain; provider-visible; exported schema admits every handler action, argument, alias and required alternative; no placeholder or shadow registration.
- **Reachable** — `availableToolsForState`, active-domain/opening-state prerequisites, phase locks, capacity, inventory, cash, certifications and enabling tools let a correct agent arrive without hidden state or caller-forged values.
- **Executed** — dispatcher validation, normalization and idempotency route to the real handler; synchronous actions mutate state; work orders bind qualified resources or queue with an actionable activation path; scheduler/Night systems actually run.
- **Effective** — the intended production, quality, risk, compliance or economic variable changes; dependent reads and settlement consume persisted truth rather than caller labels; every sale outlet enforces the same gates.
- **Observable and recoverable** — observations, status tools, alerts, deadlines and opportunities disclose state, prerequisites and the next enabling tool; rejection codes are specific and non-destructive; retry and recovery paths work.
- **Settled and durable** — cash, receivables, inventory and NAV post once; invariants and snapshots survive the next tick, phase and year boundary; scoring includes the relevant assets and liabilities.
- **Repeatable and economical** — a second cycle or equivalent season path works, guard paths fail safely, and a fixed-seed 365-day run can reach terminal state without harness faults. Report technical support and economic viability separately; neither generic reference profitability nor one seed establishes entity profitability.

For each stage record the public tool/action and exact schema, registration and availability predicate, handler, engine mutation, scheduler/Night caller, persisted state and invariants, observation/alert, ledger/NAV settlement, exact source symbol, and evidence class. A helper, constant, state field or notice without a live caller is not an implemented loop.

Walk every one of these union-rep-specific stages and decide whether the described reality is actually present, reachable and consequential:

1. **Identity, service ID and discovery.** Verify the `union_rep` entry in `SPECIALISTS` carries topic `labour`, a 5,000¢ fee, the fastest 1-day reply lag, accuracy 0.80, bias 0.06, and that `consultationToolEntries` plus `exportToolSchemas` expose both the standard request and the `consult_union_rep` letter tool exactly once. Check the ID is not aliased to the other specialists and that fee, lag and topic are visible before committing.

2. **What it actually does versus what it only records.** Determine whether a consultation changes real wage or working-condition outcomes or only appends a letter/record. Verify the handler produces advice that a labour or cost gate consumes, that the 0.80/0.06 draw shapes a real wage or condition decision, and that no path charges the fee with the advice never materialising.

3. **Best time to engage.** With the fastest 1-day lag, the rep can be engaged close to a hiring, pay or working-condition decision; verify the reply lands in time for that decision and that freshness is enforced rather than assumed. Best practice is to request once the labour plan is known; check the agent can see the lag and the deadline.

4. **Worst time to engage and lag consequences.** Even a 1-day lag can miss a same-day pay decision or a year-boundary close. Verify `advanceConsultationNight` truly advances the clock, that a late request cannot be backdated to day 0, and that no caller-supplied ready day bypasses the single-night lag or a phase lock.

5. **Booking, lead time and capacity.** Verify `requestConsultation` and the `consult_union_rep` letter tool each create one trackable consultation, `advanceConsultationNight` counts down to ready on the next night, and duplicate requests or idempotency keys cannot double-book or double-bill. Check integer day arithmetic, unique IDs and that the two entry paths do not create two charges for one service.

6. **Pricing and reputation.** Verify the 5,000¢ fee debits once on a valid request (the cheapest specialist), that accuracy 0.80 and bias 0.06 shape advice quality, and that the conflict posture is honest. Check the fee is not caller-adjustable and that cancellation or failure never mints cash back or leaves a phantom debit.

7. **Service quality and gates.** Confirm the accuracy/bias draw is applied and a low roll degrades advice rather than returning a perfect answer. Verify wage/working-condition advice actually feeds a labour cost or compliance gate so a poor draw changes an outcome rather than only a label.

8. **Cancellation, penalties and failure modes.** Verify cancelling a pending letter is non-destructive, expired or failed replies have a defined fee/refund outcome and rejection codes (insufficient cash, wrong phase, duplicate ID) are specific and recoverable. Check no path posts the fee while dropping the advice, and that guards leave cash and NAV intact.

9. **Interaction with fields, herds, machines and staff.** The rep consumes persisted labour and ledger state and binds no work order, machine, field or herd. Verify no hidden dependency on machine capacity, that advice cannot itself mutate crop or livestock state, and that its only state effects are the consultation record and the fee debit.

10. **Settlement, ledger and NAV.** Verify `postLedgerEntry` posts the 5,000¢ debit exactly once, that cash and NAV reflect it at the same tick, and that `scoreFarmRun` accounts for it. Check persistence across the next tick and the year boundary and that no second path (standard request plus letter tool) recharges the same consultation.

11. **Standing and reputation.** Verify whether using the rep moves any buyer/lender standing or reputation band; if it is standing-neutral, flag that explicitly. Check that STRONG/STABLE/WATCH/RESTRICTED bands are not silently moved by a labour consultation and that any claimed effect has a live caller.

12. **Profit and repeatability.** Reconcile the 5,000¢ cost against the value of correct wage/condition advice in a fixed-seed season; a second engagement must work with a fresh 1-day lag. Report technical support and economic viability separately; do not infer value from a scripted reference or a single seed.

13. **Invariants, guard paths and 365-day durability.** Verify `assertStateInvariants` holds after the fee posts, after `runTick` and across the year boundary; that too-early, too-late, insufficient-cash and duplicate paths fail safely; and that a fixed-seed 365-day run using the rep reaches terminal state without harness faults or money minting.

## 4. Verify reality against intent in the codebase

Re-derive reality from current code. Start at `TOOL_REGISTRY`, follow `providerVisibleTools`/`exportToolSchemas`, `availableToolsForState`, `validateToolArgs`/`normalizeToolArgKeys`, and `invokeTool`, then trace handler → engine mutation → scheduler/Night → observation → ledger/scoring → invariants. Search for callers of every named helper. Check success and rejection/rollback paths, duplicate registrations, schema parity, caller-controlled economics, units and integer quantities, ID uniqueness, phase/horizon boundaries, and persistence across a tick. Use the current owner of a split or moved symbol rather than assuming an older aggregate file still contains it.

Specifically verify:

- `src/farmbench/engine/consultation.ts#SPECIALISTS`, `src/farmbench/engine/consultation.ts#requestConsultation`, `src/farmbench/engine/consultation.ts#advanceConsultationNight` — that the union-rep identity, fee, lag, accuracy/bias are real and the Night caller advances the 1-day reply.
- `src/farmbench/tools/registry/consultation.ts#consultationToolEntries`, `src/farmbench/tools/registry.ts#exportToolSchemas` — that both the request and `consult_union_rep` letter tools are provider-visible with schemas admitting the union-rep ID and required arguments.
- `src/farmbench/engine/ledger.ts#postLedgerEntry`, `src/farmbench/engine/scoring.ts#scoreFarmRun` — that the 5,000¢ fee posts once and is counted in NAV and scoring.
- `src/farmbench/engine/observe.ts#buildObservation`, `src/farmbench/engine/tick.ts#runTick` — that the pending/ready consultation is observable and advances on the next tick.
- `src/farmbench/engine/state/invariants.ts#assertStateInvariants` — that a tick and the year boundary cannot double-charge or corrupt the consultation state.

## 5. Scope guardrails

Keep scope focused on the union-rep specialist and the systems that make the engagement work. Do not audit the full labour system, worker home lives, the other specialists or farm operations except where a union-rep consultation directly depends on them (a wage or working-condition decision, a fee debit). Workers are working capacity only, on time and gone at day's end; home life is out of scope. If the `consult_union_rep` letter tool is documented but advisory-only or unwired, finding and documenting that gap is the point of the audit, not a failure of the prompt.

## 6. Deliverables

Use one overall verdict: **Fully functional**, **Partially functional**, **Not functional**, or **Not verifiable**. Give separate technical-support and economic results. A source-only audit may establish a defect or an impossibility, but must not claim runtime success.

Write results to `prompt_results/entity-readiness/contractors/union-representative/` under `prompt_results/`, never to an earlier audit folder. Include a `README.md` index, one document per section-3 stage, `findings-and-fixes.md`, and `verification.md`. Each stage needs an evidence matrix and the complete trace above. Rank findings as Critical (core-loop blocker, state corruption, harness crash or money mint), High (advertised capability dead, materially misleading, economically exploitable or major compliance gap), Medium (partial mechanic, hidden state or material agent friction), or Low (localized schema/document/helper drift). Every finding needs an exact file/symbol fix and a proposed positive and negative regression scenario. Do not modify source, tests, catalogs, configuration or `lat.md/` during the audit.

## Current implementation notes (post-remediation)

New/renamed symbols: `src/farmbench/engine/reputation.ts#REPUTATION_TRUSTED_MIN_SCORE` is newly exported and drives the persisted trusted-standing band used by contractor counterparties. `src/farmbench/engine/workforce.ts#MAX_SPEND_AUTHORITY_CENTS` is the exported bounded spend authority relevant to union wage decisions.
Changed files: `src/farmbench/engine/reputation.ts`, `src/farmbench/engine/consultation.ts`, `src/farmbench/tools/registry/machinery/hire-contractor.ts`, `src/farmbench/engine/coop-system.ts`, `src/farmbench/engine/machinery.ts`, `src/farmbench/engine/workforce.ts`
Resolved (verified in current source; do not re-report as open):
- H-1 is resolved: consult_union_rep exports a closed schema with brief/question/requestKey/letterId.
- H-2 is resolved: same-day duplicate booking is deduped by requestKey so both routes charge once.
- S-02 is resolved: cancelConsultation reverses booking standing.
Remaining caveat: Advice never changes a wage/condition term and legacy replies never expire; no runtime probe was performed.
