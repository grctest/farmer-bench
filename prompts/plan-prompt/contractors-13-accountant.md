# Prompt: The accountant (FarmBench individual-entity audit)

You are auditing FarmBench for agentic readiness under **one narrow entity: the `accountant` paid specialist**. This is not the whole finance system, a tax-strategy persona, a lender-package audit, or a general consultation-service review. The question is whether this **one provider** is simulated end to end: its catalog identity as a specialist, its fee and reply lag, its accuracy/bias and conflict posture, the exact moment it is worth engaging, the tax filings and §179/bonus/MACRS depreciation elections and lender cash-flow projection it is supposed to produce, the `professional_fees` ledger entry it posts, and what an agent gets when it is too early, too late, or billed twice. Everything about the accountant that a benchmark farmer would need to reason about is in scope; everything that is not the accountant is out of scope except where a consultation directly depends on it.

## 1. Read the design docs first, and only these

Read all non-test Markdown files directly under `lat.md/` (exclude `lat.md/tests/**` and `lat.md/.cache/**`), plus root `README.md` and `CHANGELOG.md`. Treat `lat.md/tool-catalog.md`, `lat.md/tool-plumbing.md`, `lat.md/tools.md` and the `lat.md/lat.md` index as the current implementation map (`lat.md/agent-readiness.md`, `lat.md/remediation-state.md`, `lat.md/code-quality-improvements.md` and `lat.md/navigation.md` are absent from this checkout); do not read `plans/` or `deferred/` to establish current status.

Focus especially on:

- `lat.md/providers.md` — specialist identities, fee schedule, reply lags, accuracy/bias, conflicts of interest.
- `lat.md/finance.md` — ledger, `professional_fees`, tax treatments, depreciation, NAV and cash-flow projection.
- `lat.md/finance-night.md` — Night settlement of fees, filings, depreciation and projected cash flow.
- `lat.md/information-programs.md` — advice accuracy/bias, freshness and how specialist advice is scored.
- `lat.md/compliance-trade.md` — filing deadlines, elections and penalty paths.
- `lat.md/scheduler.md`, `lat.md/scoring.md` — delayed replies and what scoring counts.
- `lat.md/tool-catalog.md`, `lat.md/tool-domains.md`, `lat.md/tool-plumbing.md` — exposed consultation tools, schemas, availability and fallbacks.

From these documents first, understand how the specialist consultation surface, the four-phase/365-day clock, delayed replies and the public tool schema are supposed to work, and what a complete accountant engagement is supposed to be able to do.

## 2. Adopt the persona

Adopt the perspective of an AI agent actually playing a full 365-day season through tool calls and hiring the `accountant` at least once for a tax filing, a §179/bonus/MACRS depreciation election and a cash-flow projection intended for the lender package. Choose and record a fixed seed, ruleset, opening scenario and horizon; do not assume seed 1 profitability or generic reference profitability proves this provider works. The agent reads its cash and asset position, decides when the 20,000¢ fee and 5-day reply lag are worth paying, files the request, waits the lag through `advanceConsultationNight`, consumes the returned advice at its 0.88 accuracy / 0.02 bias, and reconciles the `professional_fees` debit against cash and NAV. It does not run the farm itself; it only buys one professional judgement and checks that the judgement lands and settles.

Work source-first. Form current findings before consulting any `agent-readiness*/`, `code-quality*/`, sales or environmental audit. Prior reports may preserve finding IDs and suggest probes, but they cannot establish current status. Use `lat locate` or direct reads if semantic search is unavailable. Do not run `bun test`, the full check chain, or a live model provider. Record the seed, ruleset, opening scenario and horizon for any evidence used. A minimal fixed-seed public-dispatcher probe is optional only with explicit operator authorization; otherwise mark runtime behavior as not re-probed. Committed artifacts are dated evidence, not proof that today's source still behaves identically.

Label every material claim **source-verified**, **committed-artifact**, **runtime-probed**, or **historical**. Source-derived arithmetic can prove an impossibility such as a harvest window falling outside the horizon, but it cannot prove that a dispatcher path succeeds.

## 3. Trace the entire end-to-end operational loop for the accountant

Classify a stage as **fully functional** only when all applicable gates pass:

- **Exposed** — exactly one registry entry; correct phase/domain; provider-visible; exported schema admits every handler action, argument, alias and required alternative; no placeholder or shadow registration.
- **Reachable** — `availableToolsForState`, active-domain/opening-state prerequisites, phase locks, capacity, inventory, cash, certifications and enabling tools let a correct agent arrive without hidden state or caller-forged values.
- **Executed** — dispatcher validation, normalization and idempotency route to the real handler; synchronous actions mutate state; work orders bind qualified resources or queue with an actionable activation path; scheduler/Night systems actually run.
- **Effective** — the intended production, quality, risk, compliance or economic variable changes; dependent reads and settlement consume persisted truth rather than caller labels; every sale outlet enforces the same gates.
- **Observable and recoverable** — observations, status tools, alerts, deadlines and opportunities disclose state, prerequisites and the next enabling tool; rejection codes are specific and non-destructive; retry and recovery paths work.
- **Settled and durable** — cash, receivables, inventory and NAV post once; invariants and snapshots survive the next tick, phase and year boundary; scoring includes the relevant assets and liabilities.
- **Repeatable and economical** — a second cycle or equivalent season path works, guard paths fail safely, and a fixed-seed 365-day run can reach terminal state without harness faults. Report technical support and economic viability separately; neither generic reference profitability nor one seed establishes entity profitability.

For each stage record the public tool/action and exact schema, registration and availability predicate, handler, engine mutation, scheduler/Night caller, persisted state and invariants, observation/alert, ledger/NAV settlement, exact source symbol, and evidence class. A helper, constant, state field or notice without a live caller is not an implemented loop.

Walk every one of these accountant-specific stages and decide whether the described reality is actually present, reachable and consequential:

1. **Identity, service ID and discovery.** Verify the `accountant` entry in `SPECIALISTS` carries topic `finance`, a 20,000¢ fee, a 5-day reply lag, accuracy 0.88, bias 0.02 and no conflict-of-interest flag, and that `requestConsultation` plus the `consultationToolEntries` registry and `exportToolSchemas` expose it exactly once as a provider-visible tool with no shadow or alias that collapses it into the lawyer or union rep. Check that the agent can discover the fee, lag and topic before committing, and that the specialist ID is stable across a tick and the year boundary.

2. **What it actually does versus what it only records.** Determine whether an accountant consultation mutates a real tax/depreciation/cash-flow outcome or merely appends a consultation record and a note. Verify the handler resolves a delayed reply with a usable filing, a §179/bonus/MACRS election and a lender-bound cash-flow projection, that the returned artifact is consumed by the loan-package gate and NAV, and that no path leaves the fee charged with the advice never materialising. A notice or a recorded log without a live consumer is not an implemented service.

3. **Best time to engage.** The 5-day lag means the request must land before the lender review window (day 1–30) closes and before the filing deadline in the season; check that advice delivered inside that window is what the package gate reads. Best practice is to request once books, inventory and asset basis are settled so the projection is not stale; verify the agent can see the lag and the deadline and that advice freshness is enforced rather than assumed.

4. **Worst time to engage and lag consequences.** Engaging too late (inside the last five days before the review window or filing cutoff, or after the year boundary) means the reply arrives after the decision it was meant to inform; engaging too early means the projection is stale by filing time. Verify `advanceConsultationNight` actually advances the clock, that a late request cannot be backdated to day 0, and that no caller-supplied completion day bypasses the 5-day lag or the phase lock.

5. **Booking, lead time and capacity.** Verify `requestConsultation` creates one trackable consultation, that `advanceConsultationNight` is the scheduler/Night caller that counts down to a ready state, and that duplicate requests, idempotency keys and a shared specialist queue cannot double-book or double-bill. Check integer day arithmetic, unique consultation IDs and that the reply becomes available at exactly the 5th night, not sooner.

6. **Pricing and reputation.** Verify the 20,000¢ fee is debited once and only on a valid request, that accuracy 0.88 and bias 0.02 shape the quality of the returned advice through the published information-source math, and that the no-conflict flag is honest (the accountant does not sell the loan it advises on). Check that the fee is not caller-adjustable and that a failed or cancelled engagement does not mint cash back or leave a phantom debit.

7. **Service quality and gates.** Confirm the advice path actually applies the accuracy/bias draw and that a low-quality roll still degrades the filing/projection rather than always returning a perfect answer. Verify the §179/bonus/MACRS election is coherent with asset basis, that the cash-flow projection respects the lender package document set, and that a poor draw changes a downstream gate rather than only a displayed quality label.

8. **Cancellation, penalties and failure modes.** Verify that cancelling a pending consultation is non-destructive, that an expired or failed reply has a defined fee/refund outcome, and that rejection codes (insufficient cash, wrong phase, duplicate ID) are specific and recoverable. Check that there is no path where the fee posts but the advice is silently dropped, and that guard failures leave cash and NAV intact.

9. **Interaction with fields, herds, machines and staff.** The accountant consumes persisted ledger, inventory and asset-basis state and does not bind a work order, machine, field or herd. Verify there is no hidden dependency on machine capacity or labour, that it cannot mutate crop or livestock state, and that its only state effects are the consultation record and the `professional_fees` entry feeding the lender package.

10. **Settlement, ledger and NAV.** Verify `postLedgerEntry` posts the 20,000¢ debit exactly once into `professional_fees`, that cash and NAV reflect it at the same tick, that any accrual is consistent, and that `scoreFarmRun` accounts for the fee. Check persistence across the next tick and the year boundary and that no second settlement path recharges the same consultation.

11. **Standing and reputation.** Verify whether using the accountant moves any buyer/lender standing or reputation band; if the specialist is documented as no-conflict but standing-neutral, flag that explicitly. Check that standing bands (STRONG/STABLE/WATCH/RESTRICTED) are not silently affected by a consultation that should not touch them, and that any claimed reputation effect has a live caller.

12. **Profit and repeatability.** Reconcile the 20,000¢ cost against the economic value of a correctly filed projection in a fixed-seed season; a second-year engagement must work with updated basis and a fresh 5-day lag. Report technical support and economic viability separately; do not infer the accountant's value from a scripted reference or a single seed.

13. **Invariants, guard paths and 365-day durability.** Verify `assertStateInvariants` holds after the fee posts, after `runTick`, and across the year boundary; that too-early, too-late, insufficient-cash and duplicate-request paths fail safely; and that a fixed-seed 365-day run that uses the accountant reaches terminal state without harness faults or money minting.

## 4. Verify reality against intent in the codebase

Re-derive reality from current code. Start at `TOOL_REGISTRY`, follow `providerVisibleTools`/`exportToolSchemas`, `availableToolsForState`, `validateToolArgs`/`normalizeToolArgKeys`, and `invokeTool`, then trace handler → engine mutation → scheduler/Night → observation → ledger/scoring → invariants. Search for callers of every named helper. Check success and rejection/rollback paths, duplicate registrations, schema parity, caller-controlled economics, units and integer quantities, ID uniqueness, phase/horizon boundaries, and persistence across a tick. Use the current owner of a split or moved symbol rather than assuming an older aggregate file still contains it.

Specifically verify:

- `src/farmbench/engine/consultation.ts#SPECIALISTS`, `src/farmbench/engine/consultation.ts#requestConsultation`, `src/farmbench/engine/consultation.ts#advanceConsultationNight` — that the accountant identity, fee, lag, accuracy/bias and conflict fields are real and that the Night caller advances the reply.
- `src/farmbench/tools/registry/consultation.ts#consultationToolEntries`, `src/farmbench/tools/registry.ts#exportToolSchemas` — that the request tool is provider-visible exactly once with a schema admitting the accountant ID and required topic/action arguments.
- `src/farmbench/engine/lender.ts#lenderPackageStatus`, `src/farmbench/engine/lender.ts#lenderReviewWindowOpen` — that the accountant's cash-flow projection is consumed by the lender package gate inside the review window.
- `src/farmbench/engine/ledger.ts#postLedgerEntry`, `src/farmbench/engine/scoring.ts#scoreFarmRun` — that the `professional_fees` debit posts once and is counted in NAV and scoring.
- `src/farmbench/engine/observe.ts#buildObservation`, `src/farmbench/engine/tick.ts#runTick`, `src/farmbench/engine/state/invariants.ts#assertStateInvariants` — that the pending/ready consultation is observable and survives a tick and the year boundary without invariant breach.

## 5. Scope guardrails

Keep scope focused on the accountant specialist and the systems that make the engagement work. Do not audit the full tax code, other specialists, lender credit mechanics, every ledger category or farm operations except where the accountant consultation directly depends on them (a fee debit, a lender package document, an asset basis). Hired professionals are a paid service here, not a management simulation. Do not treat the farmer's home life, family or succession as in scope. If a capability such as a filing or projection is documented but advisory-only or unwired, finding and documenting that gap is the point of the audit, not a failure of the prompt.

## 6. Deliverables

Use one overall verdict: **Fully functional**, **Partially functional**, **Not functional**, or **Not verifiable**. Give separate technical-support and economic results. A source-only audit may establish a defect or an impossibility, but must not claim runtime success.

Write results to `prompt_results/entity-readiness/contractors/accountant/` under `prompt_results/`, never to an earlier audit folder. Include a `README.md` index, one document per section-3 stage, `findings-and-fixes.md`, and `verification.md`. Each stage needs an evidence matrix and the complete trace above. Rank findings as Critical (core-loop blocker, state corruption, harness crash or money mint), High (advertised capability dead, materially misleading, economically exploitable or major compliance gap), Medium (partial mechanic, hidden state or material agent friction), or Low (localized schema/document/helper drift). Every finding needs an exact file/symbol fix and a proposed positive and negative regression scenario. Do not modify source, tests, catalogs, configuration or `lat.md/` during the audit.

## Current implementation notes (post-remediation)

New/renamed symbols: `src/farmbench/engine/reputation.ts#REPUTATION_TRUSTED_MIN_SCORE` is newly exported and drives the persisted trusted-standing band used by contractor counterparties. `src/farmbench/engine/tax.ts#applyTaxElection` and `src/farmbench/engine/tax.ts#TAX_ELECTION_PREFIX` are exported tax-election authorities.
Changed files: `src/farmbench/engine/reputation.ts`, `src/farmbench/engine/consultation.ts`, `src/farmbench/tools/registry/machinery/hire-contractor.ts`, `src/farmbench/engine/coop-system.ts`, `src/farmbench/engine/machinery.ts`, `src/farmbench/engine/tax.ts`
Resolved (verified in current source; do not re-report as open):
- S-02 is resolved: consultation.ts#cancelConsultation reverses booking standing on cancellation.
- Fee, lag, reply resolution and lender-artifact settlement are live in current source.
Remaining caveat: Discovery naming and ready-reply alerts remain open; no runtime probe was performed.
