# Prompt: The lawyer (FarmBench individual-entity audit)

You are auditing FarmBench for agentic readiness under **one narrow entity: the `lawyer` paid specialist**. This is not the whole consultation system, a legal-strategy persona, a contract-negotiation simulation, or a general dispute-resolution review. The question is whether this **one provider** is simulated end to end: its catalog identity, its 30,000¢ fee and longest 6-day reply lag, its 0.84 accuracy / 0.03 bias and no-conflict posture, contract-review and dispute and negotiation-support outcomes, the moment it is worth engaging, and what an agent gets when it is too early, too late, or billed twice. Everything about the lawyer that a benchmark farmer would need to reason about is in scope; everything else is out of scope except where a consultation directly depends on it.

## 1. Read the design docs first, and only these

Read all non-test Markdown files directly under `lat.md/` (exclude `lat.md/tests/**` and `lat.md/.cache/**`), plus root `README.md` and `CHANGELOG.md`. Treat `lat.md/tool-catalog.md`, `lat.md/tool-plumbing.md`, `lat.md/tools.md` and the `lat.md/lat.md` index as the current implementation map (`lat.md/agent-readiness.md`, `lat.md/remediation-state.md`, `lat.md/code-quality-improvements.md` and `lat.md/navigation.md` are absent from this checkout); do not read `plans/` or `deferred/` to establish current status.

Focus especially on:

- `lat.md/providers.md` — specialist identities, fee schedule, reply lags, accuracy/bias and conflicts of interest.
- `lat.md/compliance-trade.md` — contracts, disputes, negotiation, deadlines and penalty paths.
- `lat.md/finance.md`, `lat.md/finance-night.md` — fee settlement, ledger and NAV effects of professional advice.
- `lat.md/information-programs.md` — advice accuracy/bias, freshness and how advice quality is scored.
- `lat.md/season-workflows.md`, `lat.md/scheduler.md` — delayed replies and the 365-day phase clock.
- `lat.md/scoring.md` — what scoring counts from specialist engagements.
- `lat.md/tool-catalog.md`, `lat.md/tool-domains.md`, `lat.md/tool-plumbing.md` — consultation tools, schemas, availability and fallbacks.

From these documents first, understand how the specialist consultation surface, the four-phase/365-day clock, delayed replies and the public tool schema are supposed to work, and what a complete lawyer engagement is supposed to be able to do.

## 2. Adopt the persona

Adopt the perspective of an AI agent actually playing a full 365-day season through tool calls and hiring the `lawyer` at least once for contract review, a dispute and negotiation support. Choose and record a fixed seed, ruleset, opening scenario and horizon; do not assume seed 1 profitability or generic reference profitability proves this provider works. The agent reads the contract or counterparty standing, decides when the 30,000¢ fee and the longest 6-day reply lag are worth paying, files the request, waits the lag through `advanceConsultationNight`, consumes the returned advice at 0.84 accuracy / 0.03 bias, and reconciles the debit against cash and NAV. It does not run the farm itself; it buys one professional judgement and checks that the judgement lands and settles.

Work source-first. Form current findings before consulting any `agent-readiness*/`, `code-quality*/`, sales or environmental audit. Prior reports may preserve finding IDs and suggest probes, but they cannot establish current status. Use `lat locate` or direct reads if semantic search is unavailable. Do not run `bun test`, the full check chain, or a live model provider. Record the seed, ruleset, opening scenario and horizon for any evidence used. A minimal fixed-seed public-dispatcher probe is optional only with explicit operator authorization; otherwise mark runtime behavior as not re-probed. Committed artifacts are dated evidence, not proof that today's source still behaves identically.

Label every material claim **source-verified**, **committed-artifact**, **runtime-probed**, or **historical**. Source-derived arithmetic can prove an impossibility such as a harvest window falling outside the horizon, but it cannot prove that a dispatcher path succeeds.

## 3. Trace the entire end-to-end operational loop for the lawyer

Classify a stage as **fully functional** only when all applicable gates pass:

- **Exposed** — exactly one registry entry; correct phase/domain; provider-visible; exported schema admits every handler action, argument, alias and required alternative; no placeholder or shadow registration.
- **Reachable** — `availableToolsForState`, active-domain/opening-state prerequisites, phase locks, capacity, inventory, cash, certifications and enabling tools let a correct agent arrive without hidden state or caller-forged values.
- **Executed** — dispatcher validation, normalization and idempotency route to the real handler; synchronous actions mutate state; work orders bind qualified resources or queue with an actionable activation path; scheduler/Night systems actually run.
- **Effective** — the intended production, quality, risk, compliance or economic variable changes; dependent reads and settlement consume persisted truth rather than caller labels; every sale outlet enforces the same gates.
- **Observable and recoverable** — observations, status tools, alerts, deadlines and opportunities disclose state, prerequisites and the next enabling tool; rejection codes are specific and non-destructive; retry and recovery paths work.
- **Settled and durable** — cash, receivables, inventory and NAV post once; invariants and snapshots survive the next tick, phase and year boundary; scoring includes the relevant assets and liabilities.
- **Repeatable and economical** — a second cycle or equivalent season path works, guard paths fail safely, and a fixed-seed 365-day run can reach terminal state without harness faults. Report technical support and economic viability separately; neither generic reference profitability nor one seed establishes entity profitability.

For each stage record the public tool/action and exact schema, registration and availability predicate, handler, engine mutation, scheduler/Night caller, persisted state and invariants, observation/alert, ledger/NAV settlement, exact source symbol, and evidence class. A helper, constant, state field or notice without a live caller is not an implemented loop.

Walk every one of these lawyer-specific stages and decide whether the described reality is actually present, reachable and consequential:

1. **Identity, service ID and discovery.** Verify the `lawyer` entry in `SPECIALISTS` carries topic `contract`, a 30,000¢ fee, the longest 6-day reply lag, accuracy 0.84, bias 0.03 and a no-conflict flag, and that `requestConsultation` and `consultationToolEntries` plus `exportToolSchemas` expose it exactly once with no alias collapsing it into the accountant or union rep. Check that fee, lag and topic are discoverable before committing and that the ID survives a tick and the year boundary.

2. **What it actually does versus what it only records.** Determine whether a consultation changes a real contract, dispute or negotiation outcome or only appends a record. Verify the handler produces review/negotiation advice that a contract or counterparty gate consumes, that the 0.84/0.03 draw shapes a real decision such as a lien-release guard or buyer term, and that no path charges the fee with the advice never materialising.

3. **Best time to engage.** The 6-day lag is the longest of any specialist, so the request must land well before contract execution, a dispute deadline or the lender review window; verify advice delivered in time is what the negotiation path reads. Best practice is to engage once the counterparty and terms are known; check that the agent can see the lag and plan around it and that freshness is enforced.

4. **Worst time to engage and lag consequences.** A request made inside the last six days before a deadline, after a dispute has closed or past the year boundary arrives too late to matter; a too-early request goes stale. Verify `advanceConsultationNight` truly advances the clock, that late requests cannot be backdated, and that no caller-supplied ready day bypasses the 6-day lag or a phase lock.

5. **Booking, lead time and capacity.** Verify `requestConsultation` creates one trackable consultation, `advanceConsultationNight` counts down to ready, and duplicate requests or idempotency keys cannot double-book or double-bill the most expensive specialist. Check integer day arithmetic, unique IDs and that readiness occurs on day 6, not sooner.

6. **Pricing and reputation.** Verify the 30,000¢ fee debits once on a valid request, that accuracy 0.84 and bias 0.03 shape advice quality, and that the no-conflict flag is honest (the lawyer does not sell the contract being reviewed). Check the fee is not caller-adjustable and that cancellation or failure never mints cash back or leaves a phantom debit.

7. **Service quality and gates.** Confirm the accuracy/bias draw is applied and a low roll degrades review quality rather than returning a perfect answer. Verify contract review, dispute and negotiation support actually feed a gate such as `COUNTERPARTY`/`counterpartyKind` classification or `lienSaleGuard`, so a poor draw changes an outcome rather than only a label.

8. **Cancellation, penalties and failure modes.** Verify cancelling a pending consultation is non-destructive, expired or failed replies have a defined fee/refund outcome, and rejection codes (insufficient cash, wrong phase, duplicate ID) are specific and recoverable. Check no path posts the fee while dropping the advice, and that guards leave cash and NAV intact.

9. **Interaction with fields, herds, machines and staff.** The lawyer consumes persisted contract, counterparty and ledger state and binds no work order, machine, field or herd. Verify no hidden dependency on capacity or labour and that its only state effects are the consultation record and the fee debit feeding a contract or negotiation gate.

10. **Settlement, ledger and NAV.** Verify `postLedgerEntry` posts the 30,000¢ debit exactly once, that cash and NAV reflect it at the same tick, and that `scoreFarmRun` accounts for it. Check persistence across the next tick and the year boundary and that no second path recharges the same consultation.

11. **Standing and reputation.** Verify whether the lawyer changes buyer/lender standing or reputation bands; if it is no-conflict but standing-neutral, flag that explicitly. Check that STRONG/STABLE/WATCH/RESTRICTED bands are not silently moved by a consultation that should not touch them and that any claimed effect has a live caller.

12. **Profit and repeatability.** Reconcile the 30,000¢ cost against the value of a correctly reviewed contract in a fixed-seed season; a second engagement must work with new terms and a fresh 6-day lag. Report technical support and economic viability separately; do not infer value from a scripted reference or a single seed.

13. **Invariants, guard paths and 365-day durability.** Verify `assertStateInvariants` holds after the fee posts, after `runTick` and across the year boundary; that too-early, too-late, insufficient-cash and duplicate paths fail safely; and that a fixed-seed 365-day run using the lawyer reaches terminal state without harness faults or money minting.

## 4. Verify reality against intent in the codebase

Re-derive reality from current code. Start at `TOOL_REGISTRY`, follow `providerVisibleTools`/`exportToolSchemas`, `availableToolsForState`, `validateToolArgs`/`normalizeToolArgKeys`, and `invokeTool`, then trace handler → engine mutation → scheduler/Night → observation → ledger/scoring → invariants. Search for callers of every named helper. Check success and rejection/rollback paths, duplicate registrations, schema parity, caller-controlled economics, units and integer quantities, ID uniqueness, phase/horizon boundaries, and persistence across a tick. Use the current owner of a split or moved symbol rather than assuming an older aggregate file still contains it.

Specifically verify:

- `src/farmbench/engine/consultation.ts#SPECIALISTS`, `src/farmbench/engine/consultation.ts#requestConsultation`, `src/farmbench/engine/consultation.ts#advanceConsultationNight` — that the lawyer identity, fee, lag, accuracy/bias and conflict fields are real and the Night caller advances the reply.
- `src/farmbench/tools/registry/consultation.ts#consultationToolEntries`, `src/farmbench/tools/registry.ts#exportToolSchemas` — that the request tool is provider-visible once with a schema admitting the lawyer ID and contract-topic arguments.
- `src/farmbench/engine/reputation.ts#COUNTERPARTY`, `src/farmbench/engine/negotiation.ts#counterpartyKind`, `src/farmbench/engine/lender.ts#lienSaleGuard` — that legal advice feeds a real counterparty or contract gate rather than a display only.
- `src/farmbench/engine/ledger.ts#postLedgerEntry`, `src/farmbench/engine/scoring.ts#scoreFarmRun` — that the fee posts once and is counted in NAV and scoring.
- `src/farmbench/engine/observe.ts#buildObservation`, `src/farmbench/engine/tick.ts#runTick`, `src/farmbench/engine/state/invariants.ts#assertStateInvariants` — that the consultation is observable and survives a tick and the year boundary without invariant breach.

## 5. Scope guardrails

Keep scope focused on the lawyer specialist and the systems that make the engagement work. Do not audit the full contract or legal code, the other specialists, lender credit mechanics in full or farm operations except where a lawyer consultation directly depends on them (a contract review, a counterparty classification, a lien-release guard, a fee debit). Hired professionals are a paid service here, not a management simulation. Do not treat the farmer's home life, family or succession as in scope. If a capability such as negotiation support is documented but advisory-only or unwired, finding and documenting that gap is the point of the audit, not a failure of the prompt.

## 6. Deliverables

Use one overall verdict: **Fully functional**, **Partially functional**, **Not functional**, or **Not verifiable**. Give separate technical-support and economic results. A source-only audit may establish a defect or an impossibility, but must not claim runtime success.

Write results to `prompt_results/entity-readiness/contractors/lawyer/` under `prompt_results/`, never to an earlier audit folder. Include a `README.md` index, one document per section-3 stage, `findings-and-fixes.md`, and `verification.md`. Each stage needs an evidence matrix and the complete trace above. Rank findings as Critical (core-loop blocker, state corruption, harness crash or money mint), High (advertised capability dead, materially misleading, economically exploitable or major compliance gap), Medium (partial mechanic, hidden state or material agent friction), or Low (localized schema/document/helper drift). Every finding needs an exact file/symbol fix and a proposed positive and negative regression scenario. Do not modify source, tests, catalogs, configuration or `lat.md/` during the audit.

## Current implementation notes (post-remediation)

New/renamed symbols: `src/farmbench/engine/reputation.ts#REPUTATION_TRUSTED_MIN_SCORE` is newly exported and drives the persisted trusted-standing band used by contractor counterparties. `src/farmbench/engine/consultation.ts#contractReviewBlock` is the exported state-derived review verdict authority.
Changed files: `src/farmbench/engine/reputation.ts`, `src/farmbench/engine/consultation.ts`, `src/farmbench/tools/registry/machinery/hire-contractor.ts`, `src/farmbench/engine/coop-system.ts`, `src/farmbench/engine/machinery.ts`
Resolved (verified in current source; do not re-report as open):
- LAW-05 is resolved: contractReviewVerdict is state-derived and persisted, and contractReviewBlock is consumed at markets.ts and market-channels.ts.
- S-02 is resolved: cancelConsultation reverses booking standing on cancellation.
Remaining caveat: LAW-06 residual un-gated outlets and silent forfeiture on cancellation remain open; no runtime probe was performed.
