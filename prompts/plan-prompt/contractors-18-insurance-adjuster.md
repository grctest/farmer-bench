# Prompt: The insurance adjuster (FarmBench individual-entity audit)

You are auditing FarmBench for agentic readiness under **one narrow entity: the `insurance_adjuster` claim relationship**. This is not the whole insurance program, a claims-persona simulation, a general farm-risk review, or a premium-subsidy audit. The question is whether this **one counterparty** is simulated end to end: the named adjuster service (`INSURANCE_ADJUSTER_SERVICE`, adjuster Dale Ringwald) whose behavior lives in the insurance engine, the 72-hour RMA notice and 7-day adjuster hold and 60-day appeal evidence window, the crop and non-crop enrollment/renewal/claim tools, the four appeal outcomes, the prevented-planting event IDs, the filing deadlines and status codes, and how a claim settles into cash and NAV. Everything about the adjuster relationship that a benchmark farmer would need to reason about is in scope; everything else is out of scope except where a claim directly depends on it.

## 1. Read the design docs first, and only these

Read all non-test Markdown files directly under `lat.md/` (exclude `lat.md/tests/**` and `lat.md/.cache/**`), plus root `README.md` and `CHANGELOG.md`. Treat `lat.md/tool-catalog.md`, `lat.md/tool-plumbing.md`, `lat.md/tools.md` and the `lat.md/lat.md` index as the current implementation map (`lat.md/agent-readiness.md`, `lat.md/remediation-state.md`, `lat.md/code-quality-improvements.md` and `lat.md/navigation.md` are absent from this checkout); do not read `plans/` or `deferred/` to establish current status.

Focus especially on:

- `lat.md/finance.md`, `lat.md/finance-night.md` — premium, indemnity, ledger and Night settlement of claims.
- `lat.md/compliance-trade.md`, `lat.md/validity-evidence.md` — notice deadlines, evidence windows and claim validity.
- `lat.md/events-markets.md`, `lat.md/weather.md` — prevented-planting events and the weather triggers behind a loss.
- `lat.md/catalog-loaders.md`, `lat.md/providers.md` — policy catalog and the absence of a named adjuster.
- `lat.md/tool-catalog.md`, `lat.md/tool-domains.md`, `lat.md/tool-plumbing.md` — insurance tools, schemas, availability and fallbacks.
- `lat.md/scheduler.md`, `lat.md/scoring.md` — holds, deadlines and what scoring counts.
- `lat.md/invariants.md` — claim-state validity across a tick and the year boundary.

From these documents first, understand how the insurance surface, the four-phase/365-day clock, notice/hold/appeal windows and the public tool schemas are supposed to work, and what a complete adjuster engagement is supposed to be able to do.

## 2. Adopt the persona

Adopt the perspective of an AI agent actually playing a full 365-day season through tool calls and filing an insurance claim: enroll or renew a policy, report a crop loss within 72 hours, declare prevented planting for a qualifying event, appeal a denial within 60 days and handle non-crop policies. Choose and record a fixed seed, ruleset, opening scenario and horizon; do not assume seed 1 profitability or generic reference profitability proves this relationship works. The agent reads its policy and the loss, decides when to file, watches the `CROP_CLAIM_NOTICE_DAYS = 3` and `CROP_ADJUSTER_HOLD_DAYS = 7` clocks, supplies appeal evidence, and reconciles indemnity and premium against cash and NAV. It does not run an insurance company; it buys coverage and tests that a claim actually settles.

Work source-first. Form current findings before consulting any `agent-readiness*/`, `code-quality*/`, sales or environmental audit. Prior reports may preserve finding IDs and suggest probes, but they cannot establish current status. Use `lat locate` or direct reads if semantic search is unavailable. Do not run `bun test`, the full check chain, or a live model provider. Record the seed, ruleset, opening scenario and horizon for any evidence used. A minimal fixed-seed public-dispatcher probe is optional only with explicit operator authorization; otherwise mark runtime behavior as not re-probed. Committed artifacts are dated evidence, not proof that today's source still behaves identically.

Label every material claim **source-verified**, **committed-artifact**, **runtime-probed**, or **historical**. Source-derived arithmetic can prove an impossibility such as a harvest window falling outside the horizon, but it cannot prove that a dispatcher path succeeds.

## 3. Trace the entire end-to-end operational loop for the insurance adjuster

Classify a stage as **fully functional** only when all applicable gates pass:

- **Exposed** — exactly one registry entry; correct phase/domain; provider-visible; exported schema admits every handler action, argument, alias and required alternative; no placeholder or shadow registration.
- **Reachable** — `availableToolsForState`, active-domain/opening-state prerequisites, phase locks, capacity, inventory, cash, certifications and enabling tools let a correct agent arrive without hidden state or caller-forged values.
- **Executed** — dispatcher validation, normalization and idempotency route to the real handler; synchronous actions mutate state; work orders bind qualified resources or queue with an actionable activation path; scheduler/Night systems actually run.
- **Effective** — the intended production, quality, risk, compliance or economic variable changes; dependent reads and settlement consume persisted truth rather than caller labels; every sale outlet enforces the same gates.
- **Observable and recoverable** — observations, status tools, alerts, deadlines and opportunities disclose state, prerequisites and the next enabling tool; rejection codes are specific and non-destructive; retry and recovery paths work.
- **Settled and durable** — cash, receivables, inventory and NAV post once; invariants and snapshots survive the next tick, phase and year boundary; scoring includes the relevant assets and liabilities.
- **Repeatable and economical** — a second cycle or equivalent season path works, guard paths fail safely, and a fixed-seed 365-day run can reach terminal state without harness faults. Report technical support and economic viability separately; neither generic reference profitability nor one seed establishes entity profitability.

For each stage record the public tool/action and exact schema, registration and availability predicate, handler, engine mutation, scheduler/Night caller, persisted state and invariants, observation/alert, ledger/NAV settlement, exact source symbol, and evidence class. A helper, constant, state field or notice without a live caller is not an implemented loop.

Walk every one of these insurance-adjuster-specific stages and decide whether the described reality is actually present, reachable and consequential:

1. **Identity, service ID and discovery.** Verify the discovery descriptor `INSURANCE_ADJUSTER_SERVICE` names the adjuster service (adjuster Dale Ringwald, response band 1–7 days) and that behavior is entirely code-driven in `src/farmbench/engine/insurance-engine.ts`; check `insuranceToolEntries` and `exportToolSchemas` expose `enroll_insurance`, `report_crop_loss`, `claim_prevented_planting`, `appeal_insurance_denial` and the non-crop enroll/renew/claim tools each exactly once. Distinguish that service identity from a bare policy record.

2. **What it actually does versus what it only records.** Determine whether filing a claim actually releases an indemnity or only appends a claim record. Verify `reportCropLossNotice`, `insuranceAppealDecision` and the adjuster hold consume persisted loss and policy state, that the hold resolves to a payable outcome, and that no path leaves a premium paid with a claim silently unprocessed.

3. **Best time to engage.** The RMA notice window is 72 hours (`CROP_CLAIM_NOTICE_DAYS = 3`); verify `report_crop_loss` is valid only inside it and that the agent sees the loss day and the deadline. Best practice is to file immediately after a covered event and to enroll/renew before the deadlines; check the agent can see sales closing day 74, acreage report day 196, premium due day 227 and the Dec-10 cutoff before committing.

4. **Worst time to engage and deadline consequences.** Late notice yields `CLAIM_LATE`, an untimely or blocked claim yields `INSURANCE_CLAIM_BLOCKED`, a valid one yields `INSURANCE_CLAIM_FILED`. Verify these codes are emitted by a real gate, that a late request cannot be backdated inside 72 hours, and that the 7-day adjuster hold and 60-day appeal window are enforced at phase boundaries.

5. **Booking, lead time and capacity.** Verify enrollment and renewal are idempotent, that a policy must be active before a loss is claimable, and that the 7-day hold is counted by integer days through `runTick`. Check there is no capacity limit invented for a process that has none, and that duplicate notice or appeal requests cannot double-file or double-pay.

6. **Pricing and reputation.** Verify premium, indemnity and any appeal-related money are computed from policy terms and observed loss, not from caller-supplied values, and that a buyer/counterparty standing band cannot override an indemnity. Check cent amounts are integers and that no path mints an indemnity larger than the covered loss.

7. **Service quality and gates.** Verify the four appeal outcomes `not_denied`, `late`, `insufficient_evidence` and `accepted` are all reachable by `insuranceAppealDecision` and that evidence actually changes the outcome. Check the prevented-planting event IDs `flood`, `drought`, `frost`, `hail`, `cold_snap`, `winter_storm`, `heat_wave` are each accepted where eligible and rejected otherwise, so a gate turns on real state.

8. **Cancellation, penalties and failure modes.** Verify cancelling or lapsing a policy, a denied claim and a returned appeal have defined, non-destructive outcomes; that rejection codes are specific; and that a failed claim cannot leave premium charged with no record or indemnity paid without a covered event. Check guards leave cash and NAV intact.

9. **Interaction with fields, herds, machines and staff.** A claim touches policy, crop/livestock loss and ledger state, not work orders or machine capacity. Verify no hidden dependency on labour, that recording a loss does not silently mutate field inventory, and that every sale outlet sees the same claim and lien-free status.

10. **Settlement, ledger and NAV.** Verify indemnity and premium post once through `postLedgerEntry`, that cash and NAV reflect them at the same tick, that receivables are counted by `scoreFarmRun`, and that claim state persists across `runTick` and the year boundary without double payment.

11. **Standing and reputation.** Verify whether a claim or denial moves any standing or reputation band; if the relationship is standing-neutral, flag it explicitly. Check that a denial or returned payment has a live consequence where documented and that any claimed effect has a live caller rather than being cosmetic.

12. **Profit and repeatability.** Reconcile premium cost against indemnity received across a fixed-seed season including a denied-and-appealed claim; a second year must require renewal before coverage. Report technical support and economic viability separately; do not infer value from a scripted reference or a single seed.

13. **Invariants, guard paths and 365-day durability.** Verify `assertStateInvariants` holds after notice, hold, appeal and indemnity, after `runTick` and across the year boundary; that late-notice, blocked-claim, insufficient-evidence and wrong-phase paths fail safely; and that a fixed-seed 365-day run using insurance reaches terminal state without harness faults or money minting.

## 4. Verify reality against intent in the codebase

Re-derive reality from current code. Start at `TOOL_REGISTRY`, follow `providerVisibleTools`/`exportToolSchemas`, `availableToolsForState`, `validateToolArgs`/`normalizeToolArgKeys`, and `invokeTool`, then trace handler → engine mutation → scheduler/Night → observation → ledger/scoring → invariants. Search for callers of every named helper. Check success and rejection/rollback paths, duplicate registrations, schema parity, caller-controlled economics, units and integer quantities, ID uniqueness, phase/horizon boundaries, and persistence across a tick. Use the current owner of a split or moved symbol rather than assuming an older aggregate file still contains it.

Specifically verify:

- `src/farmbench/tools/registry/insurance.ts#insuranceToolEntries`, `src/farmbench/tools/registry.ts#exportToolSchemas` — that every crop and non-crop insurance tool is provider-visible once with a schema admitting event IDs, notice days and appeal evidence.
- `src/farmbench/engine/insurance-engine.ts#reportCropLossNotice`, `src/farmbench/engine/insurance-engine.ts#insuranceAppealDecision` — that the 72-hour notice, 7-day hold, 60-day evidence window and four appeal outcomes are all live and distinct.
- `src/farmbench/engine/observe.ts#buildObservation`, `src/farmbench/engine/tick.ts#runTick` — that `CLAIM_LATE`, `INSURANCE_CLAIM_FILED` and `INSURANCE_CLAIM_BLOCKED` are observable and deadlines advance on a tick.
- `src/farmbench/engine/ledger.ts#postLedgerEntry`, `src/farmbench/engine/scoring.ts#scoreFarmRun` — that premium and indemnity post once and are counted in NAV and scoring.
- `src/farmbench/engine/state/invariants.ts#assertStateInvariants` — that claim state and settlement survive a tick and the year boundary without invariant breach.

## 5. Scope guardrails

Keep scope focused on the adjuster relationship and the claim systems that make it work. Do not audit the full crop-insurance program, premium subsidies, other specialists or farm operations except where a claim directly depends on them (a covered loss, a policy, a ledger entry). Do not treat the farmer's home life, family or succession as in scope. If a documented element such as a prevented-planting event or an appeal outcome is advisory-only or unwired, finding and documenting that gap — including the named-adjuster service identity — is the point of the audit, not a failure of the prompt.

## 6. Deliverables

Use one overall verdict: **Fully functional**, **Partially functional**, **Not functional**, or **Not verifiable**. Give separate technical-support and economic results. A source-only audit may establish a defect or an impossibility, but must not claim runtime success.

Write results to `prompt_results/entity-readiness/contractors/insurance-adjuster/` under `prompt_results/`, never to an earlier audit folder. Include a `README.md` index, one document per section-3 stage, `findings-and-fixes.md`, and `verification.md`. Each stage needs an evidence matrix and the complete trace above. Rank findings as Critical (core-loop blocker, state corruption, harness crash or money mint), High (advertised capability dead, materially misleading, economically exploitable or major compliance gap), Medium (partial mechanic, hidden state or material agent friction), or Low (localized schema/document/helper drift). Every finding needs an exact file/symbol fix and a proposed positive and negative regression scenario. Do not modify source, tests, catalogs, configuration or `lat.md/` during the audit.

## Current implementation notes (post-remediation)

New/renamed symbols: `src/farmbench/engine/reputation.ts#REPUTATION_TRUSTED_MIN_SCORE` is newly exported and drives the persisted trusted-standing band used by contractor counterparties. `src/farmbench/engine/insurance-engine.ts#indemnityCentsFromPolicy` and `src/farmbench/engine/waste-system.ts#pollutionRiderPremiumCents` are exported indemnity/premium authorities.
Changed files: `src/farmbench/engine/reputation.ts`, `src/farmbench/engine/consultation.ts`, `src/farmbench/tools/registry/machinery/hire-contractor.ts`, `src/farmbench/engine/coop-system.ts`, `src/farmbench/engine/machinery.ts`, `src/farmbench/engine/insurance-engine.ts`
Resolved (verified in current source; do not re-report as open):
- No stale finding was resolved: enrollment, notice/hold/appeal clocks, four appeal outcomes and indemnity settlement were re-verified live.
Remaining caveat: indemnity averages actual yield over all planted acres of the crop, insured or not (High); the late-notice code is labelled two ways, and the denial is recorded only at day-365 settlement while the appeal window runs from the loss day; no runtime probe was performed.
