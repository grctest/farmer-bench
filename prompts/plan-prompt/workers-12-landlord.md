# Prompt: The landlord stakeholder (FarmBench individual-entity audit)

You are auditing FarmBench for agentic readiness under **one narrow stakeholder: the "Landlord"** — the counterparty behind leased land, rent negotiation and lease terms. This is not a whole-farm land strategy, a general negotiation guide, a lender or insurer audit, or a season simulation. The question is whether this **one counterparty** is simulated end to end: its reputation key, its negotiation profile, the lease forms it offers, notice and renewal dates, conservation restrictions and clawbacks, the rent-renegotiation path, how standing affects terms and NAV, and the named lessor `landlord-hansen` versus the abstract `landlord` key. Everything about the landlord that a benchmark farmer would need to reason about is in scope; everything that is not the landlord is out of scope except where a lease action directly depends on it.

## 1. Read the design docs first, and only these

Read all non-test Markdown files directly under `lat.md/` (exclude `lat.md/tests/**` and `lat.md/.cache/**`), plus root `README.md` and `CHANGELOG.md`. Treat `lat.md/tool-catalog.md`, `lat.md/tool-plumbing.md` and `lat.md/tools.md` as the current implementation map (`agent-readiness.md`, `remediation-state.md`, `code-quality-improvements.md` and `navigation.md` are absent from this checkout); do not read `plans/` or `deferred/` to establish current status.

Focus especially on:

- `lat.md/community-welfare.md#Counterparty reputation`, `lat.md/enterprise-economics.md#Options and negotiation` — Counterparties, relationship weight, concession schedule, reservation spread and expiry.
- `lat.md/land-water.md` — Leased land, field boundaries, conservation restrictions and set-asides.
- `lat.md/finance.md` — Fixed cash rent, flexible rent, crop-share and grazing leases, rent settlement and NAV.
- `lat.md/events-markets.md` — Lease offers, renewal deadlines and landlord-triggered events.
- `lat.md/community-welfare.md#Community standing` — Neighbour and counterparty catalogs; check whether a named landlord entry exists.
- `lat.md/tool-catalog.md`, `lat.md/tool-domains.md`, `lat.md/tool-plumbing.md` — Negotiation and rent-renegotiation tools, schemas, fallbacks and deadlines.

From these documents first, understand how the world, the four-phase/365-day phase clock, negotiation rounds, lease terms and the public tool surface are supposed to work, and what a complete, workable landlord relationship is supposed to be able to do.

## 2. Adopt the persona

Adopt the perspective of an AI agent actually playing a full 365-day season through tool calls, dealing with the landlord for the land it farms. Choose and record a fixed seed, ruleset, opening scenario and horizon; do not assume seed 1 profitability or generic reference profitability proves this relationship works. The agent discovers the `COUNTERPARTY.landlord` reputation key, opens a negotiation against the `neg-landlord-standard` profile, chooses among fixed cash rent, flex, crop-share and pasture/grazing leases, respects notice and renewal dates, observes conservation restrictions and clawbacks, renegotiates rent when the tool allows, and carries landlord standing into NAV. It treats the landlord strictly as a working counterparty with no home-life or family dimension.

Work source-first. Form current findings before consulting any `agent-readiness*/`, `code-quality*/`, sales or environmental audit. Prior reports may preserve finding IDs and suggest probes, but they cannot establish current status. Use `lat locate` or direct reads if semantic search is unavailable. Do not run `bun test`, the full check chain, or a live model provider. Record the seed, ruleset, opening scenario and horizon for any evidence used. A minimal fixed-seed public-dispatcher probe is optional only with explicit operator authorization; otherwise mark runtime behavior as not re-probed. Committed artifacts are dated evidence, not proof that today's source still behaves identically.

Label every material claim **source-verified**, **committed-artifact**, **runtime-probed**, or **historical**. Source-derived arithmetic can prove an impossibility such as a harvest window falling outside the horizon, but it cannot prove that a dispatcher path succeeds.

## 3. Trace the entire end-to-end operational loop for the landlord

Classify a stage as **fully functional** only when all applicable gates pass:

- **Exposed** — exactly one registry entry; correct phase/domain; provider-visible; exported schema admits every handler action, argument, alias and required alternative; no placeholder or shadow registration.
- **Reachable** — `availableToolsForState`, active-domain/opening-state prerequisites, phase locks, capacity, inventory, cash, certifications and enabling tools let a correct agent arrive without hidden state or caller-forged values.
- **Executed** — dispatcher validation, normalization and idempotency route to the real handler; synchronous actions mutate state; work orders bind qualified resources or queue with an actionable activation path; scheduler/Night systems actually run.
- **Effective** — the intended production, quality, risk, compliance or economic variable changes; dependent reads and settlement consume persisted truth rather than caller labels; every sale outlet enforces the same gates.
- **Observable and recoverable** — observations, status tools, alerts, deadlines and opportunities disclose state, prerequisites and the next enabling tool; rejection codes are specific and non-destructive; retry and recovery paths work.
- **Settled and durable** — cash, receivables, inventory and NAV post once; invariants and snapshots survive the next tick, phase and year boundary; scoring includes the relevant assets and liabilities.
- **Repeatable and economical** — a second cycle or equivalent season path works, guard paths fail safely, and a fixed-seed 365-day run can reach terminal state without harness faults. Report technical support and economic viability separately; neither generic reference profitability nor one seed establishes entity profitability.

For each stage record the public tool/action and exact schema, registration and availability predicate, handler, engine mutation, scheduler/Night caller, persisted state and invariants, observation/alert, ledger/NAV settlement, exact source symbol, and evidence class. A helper, constant, state field or notice without a live caller is not an implemented loop.

Walk every one of these landlord-specific stages and decide whether the described reality is actually present, reachable and consequential:

1. **Identity, role and reachability.** Verify `COUNTERPARTY.landlord` exists as the reputation key and that `get_reputation` exposes it. Verify the named lessor `landlord-hansen` (Hansen Family Farm Lessor, 40 acres) is loaded by `loadCommunityCatalog`, is the default lessor in `create_lease`, and is resolved by `landlordReputationKey`; check whether it is more than cosmetic or whether negotiation still runs off the global `landlord` key and `neg-landlord-standard` profile. Check that `counterpartyKind` classifies the landlord correctly and that the negotiation and rent tools are provider-visible and reachable without a forged counterparty ID.

2. **Best and worst relations and lease assignment.** Best relations are high standing, timely rent, respect for conservation terms and early renewal; worst relations are late payment, conservation breaches and hostile renegotiation. Verify standing moves the landlord's willingness and terms, that `negotiationToolEntries` exposes the negotiation path, and that a poor relationship produces worse rent or refusal rather than the same deal. Confirm the `neg-landlord-standard` profile is the one actually selected for this counterparty.

3. **Standing as the gating credential, and reputation.** Verify `get_reputation` reports landlord standing and that `COUNTERPARTY.landlord` is the key the negotiation handler reads. Check that standing is bounded and persisted, that it changes terms within a published band, and that no caller can inject an arbitrary standing or relationship score. Confirm landlord standing reaches NAV through the scoring path.

4. **Negotiation profile and scheduling of rounds.** Verify the profile is `neg-landlord-standard` with exactly 5 rounds, a 1%/1% concession schedule, a 35% relationship weight, an 8% reservation spread and a 14-day expiry. Check that each round is driven by the handler, that the expiry closes or resets the offer, that relationship weight actually shifts terms, and that a missed deadline is observable and recoverable rather than a silent state loss. Treat round budget and expiry as the landlord's "capacity and fatigue" limit.

5. **Task assignment, review and delegation.** Verify the rent-renegotiation tool validates the counterparty, current lease and proposed terms before mutating state, and that `ORG_OWNER_ID` governs who may bind the farm to a lease. Check that a rejected offer rolls back without changing cash, NAV or the lease record, that alias keys normalize correctly, and that no caller-supplied rent overrides the negotiated value.

6. **Payroll analogue: rent settlement and standing in NAV.** Verify rent — whether fixed cash, flex or crop-share — posts once through `postLedgerEntry`, settles through cash or receivables, and is included in NAV and `scoreFarmRun`. Check that landlord standing is reflected in NAV and that a rent obligation cannot be paid twice or skipped without consequence.

7. **Safety and compliance analogue: conservation restrictions and clawbacks.** Verify conservation lease restrictions are real constraints on field operations and that a breach triggers a clawback through the ledger rather than a notice. Check that notice and renewal dates are published in observations, that a missed notice has a concrete consequence, and that these obligations persist across ticks and the year boundary.

8. **Performance, coaching and autonomy.** Verify the agent can see standing, offer status, rounds remaining and expiry and a next enabling action. Check that consistent good dealing measurably improves terms and that the landlord's autonomy (accept, counter, refuse) is simulated rather than a rubber stamp; a neglected relationship does not silently recover.

9. **Specific duties: lease forms.** Verify all four lease forms — fixed cash rent, flex, crop-share and pasture/grazing — are distinct, selectable and settle differently. Check that crop-share actually shares production risk and revenue, flex rent responds to a published index or yield basis, grazing leases affect the land state, and no two forms collapse into the same cash amount.

10. **Interaction with land, finance and events.** Verify a lease binds a real field, that land state, conservation set-asides and field availability reflect the lease, and that landlord events (renewal offers, rent calls, clawbacks) mutate persisted state. Confirm the lease reaches `buildSettlementTicket`-style channels only where crop-share output is actually sold, and that no lease path bypasses grade or price gates.

11. **Failure modes.** Confirm the named failures are real and consequential: an unknown or cosmetic-only lessor ID, a missed renewal deadline, a conservation breach with clawback, a failed negotiation at expiry and an unpayable rent call. For each, verify the guard path fails safely — no cash mint, no duplicated lease, no standing silently reset — and that recovery is actionable through a public tool.

12. **Economics, invariants and repeatability.** Reconcile a fixed-seed 365-day run through rent, clawbacks, crop-share settlement and standing effects into `postLedgerEntry`, `scoreFarmRun` and `assertStateInvariants`. Repeat a second lease cycle to prove standing, lease state and expiry are durable, and prove guard paths fail safely. Report technical support and economic viability separately; do not infer relationship profitability from the scripted reference or one seed.

13. **Deadline observability and negotiation recovery.** Verify notice and renewal dates and the 14-day offer expiry are published through `buildObservation` with a specific rejection code when missed, and that a lapsed offer can be reopened rather than silently lost. Check that the 35% relationship weight and 8% reservation spread produce a bounded outcome that both sides can accept, and that an unanswered rent call is recoverable through a public tool.

14. **Year-boundary lease continuity.** Verify the lease, standing and any crop-share obligation carry across the year boundary without duplication or erasure, and that `assertStateInvariants` rejects a second lease on the same field or an unpaid rent obligation that vanished. Confirm the next season's negotiation starts from persisted standing, not a reset value.

## 4. Verify reality against intent in the codebase

Re-derive reality from current code. Start at `TOOL_REGISTRY`, follow `providerVisibleTools`/`exportToolSchemas`, `availableToolsForState`, `validateToolArgs`/`normalizeToolArgKeys`, and `invokeTool`, then trace handler → engine mutation → scheduler/Night → observation → ledger/scoring → invariants. Search for callers of every named helper. Check success and rejection/rollback paths, duplicate registrations, schema parity, caller-controlled economics, units and integer quantities, ID uniqueness, phase/horizon boundaries, and persistence across a tick.

Specifically verify:

- `src/farmbench/engine/reputation.ts#COUNTERPARTY`, `src/farmbench/engine/negotiation.ts#counterpartyKind`, `src/farmbench/tools/registry/advanced-systems.ts#negotiationToolEntries` — that the landlord key, profile and negotiation tools are live and correctly typed.
- `src/farmbench/catalog/community.ts#loadCommunityCatalog` — that the absence of a named landlord ID is confirmed, not assumed, and that any alias for it is flagged.
- `src/farmbench/engine/observe.ts#buildObservation`, `src/farmbench/engine/tick.ts#runTick` — that notice deadlines, rounds and expiry are observable and advance on the clock.
- `src/farmbench/engine/ledger.ts#postLedgerEntry`, `src/farmbench/engine/scoring.ts#scoreFarmRun`, `src/farmbench/engine/state/invariants.ts#assertStateInvariants` — that rent, clawbacks and landlord standing settle once and survive the next tick and year boundary.

## 5. Scope guardrails

Keep scope focused on the landlord as a **working counterparty only**. Workers and counterparties turn up for work on time and disappear at the end of the day; there is no home life, housing, family or off-duty simulation, and no social relationship with the landlord — that boundary is not a gap to report. Do not audit crop production, machinery, marketing or other stakeholders except where a lease action directly depends on land, finance or a negotiation tool. If a mechanic is documented but advisory-only or unwired, finding and documenting that gap is the point of the audit, not a failure of the prompt.

## 6. Deliverables

Use one overall verdict: **Fully functional**, **Partially functional**, **Not functional**, or **Not verifiable**. Give separate technical-support and economic results. A source-only audit may establish a defect or an impossibility, but must not claim runtime success.

Write results to `prompt_results/entity-readiness/workers/landlord/` under `prompt_results/`, never to an earlier audit folder. Include a `README.md` index, one document per section-3 stage, `findings-and-fixes.md`, and `verification.md`. Each stage needs an evidence matrix and the complete trace above. Rank findings as Critical (core-loop blocker, state corruption, harness crash or money mint), High (advertised capability dead, materially misleading, economically exploitable or major compliance gap), Medium (partial mechanic, hidden state or material agent friction), or Low (localized schema/document/helper drift). Every finding needs an exact file/symbol fix and a proposed positive and negative regression scenario. Do not modify source, tests, catalogs, configuration or `lat.md/` during the audit.

## Current implementation notes (post-remediation)

New/renamed symbols: `src/farmbench/engine/delegation.ts#FOREMAN_CRITICAL_OVERRIDE_MIN_SCORE`, `src/farmbench/engine/workforce.ts#MAX_SPEND_AUTHORITY_CENTS`, `src/farmbench/engine/reputation.ts#regulatorStandingView`, `src/farmbench/engine/work-windows.ts#workWindowGateForOrder`.
Changed files: `src/farmbench/engine/workforce.ts`, `src/farmbench/engine/delegation.ts`, `src/farmbench/engine/reputation.ts`, `src/farmbench/engine/labor-system.ts`, `src/farmbench/engine/work-windows.ts`, `src/farmbench/engine/scheduler/capacity.ts`, `src/farmbench/engine/community.ts`.
Resolved in current source (do not re-report as open):
- Audit now-fixed items hold: per-role wage bands, the overtime multiplier, `orderHours = 0` at Night, named-lessor standing priced in scoring, supplier/buyer standing, and certification gates.
- `landlord-hansen` is a named lessor loaded from the community catalog and the default in `create_lease`; `landlordReputationKey` is read by `scoreFarmRun`.
- `MAX_SPEND_AUTHORITY_CENTS` bounds delegated spend and `regulatorStandingView` publishes standing on the observation path.
Remaining caveat: LL-02..LL-05 were still OPEN in the matching audit (lease-form terms, agent-made accept/counter/refuse, negotiated lease always fixed, cosmetic named lessor); LL-01's "no named landlord" premise is corrected in this prompt. No runtime probe was performed.
