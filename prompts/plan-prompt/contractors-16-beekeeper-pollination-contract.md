# Prompt: The beekeeper and the pollination contract (FarmBench individual-entity audit)

You are auditing FarmBench for agentic readiness under **one narrow entity: the beekeeper pollination contract**. This is not the honey-bee livestock simulation, a general apiary review, a neighbour-relations persona, or a whole-crop pollination strategy. The question is whether this **one service** is simulated end to end: the neighbour-apiary identity and why it is not itself bookable, the `manage_bees` offers/accept/inspect path that is the real booking surface, how a fee per hive is priced and capacity is derived from living colonies, the bloom-window logic, the renting of colonies onto a contracted field through apiary seams, the settlement risk strings, and what happens to on-farm hive contribution when colonies are rented out. Everything about the beekeeper contract that a benchmark farmer would need to reason about is in scope; everything else is out of scope except where pollination directly depends on it.

## 1. Read the design docs first, and only these

Read all non-test Markdown files directly under `lat.md/` (exclude `lat.md/tests/**` and `lat.md/.cache/**`), plus root `README.md` and `CHANGELOG.md`. Treat `lat.md/tool-catalog.md`, `lat.md/tool-plumbing.md`, `lat.md/tools.md` and the `lat.md/lat.md` index as the current implementation map (`lat.md/agent-readiness.md`, `lat.md/remediation-state.md`, `lat.md/code-quality-improvements.md` and `lat.md/navigation.md` are absent from this checkout); do not read `plans/` or `deferred/` to establish current status.

Focus especially on:

- `lat.md/livestock.md`, `lat.md/livestock-systems.md` — apiary state, living colonies, hive value and on-farm contribution.
- `lat.md/spatial-realism.md`, `lat.md/state-seams.md` — neighbour-apiary distance, apiary seams and colony placement onto a field.
- `lat.md/crops.md` — pollination sensitivity, bloom windows and hive-per-acre requirements.
- `lat.md/information-programs.md`, `lat.md/providers.md` — neighbour standing and whether the apiary is a provider or a contract counterparty.
- `lat.md/marketing-channels.md`, `lat.md/finance-night.md` — settlement risk strings and Night settlement of contract fees.
- `lat.md/tool-catalog.md`, `lat.md/tool-domains.md`, `lat.md/tool-plumbing.md` — the apiary-contract tools, schemas, availability and fallbacks.

From these documents first, understand how the apiary-contract surface, the four-phase/365-day clock, colony seams and the public tool schema are supposed to work, and what a complete pollination engagement is supposed to be able to do.

## 2. Adopt the persona

Adopt the perspective of an AI agent actually playing a full 365-day season through tool calls and contracting pollination from the neighbour apiary. Choose and record a fixed seed, ruleset, opening scenario and horizon; do not assume seed 1 profitability or generic reference profitability proves this service works. The agent reads its pollination-sensitive crop acreage and the neighbour's offers, decides whether to accept a `POLL-…` offer, checks the per-hive fee and living-colony capacity, accepts one contract for the target year, watches the colonies get briefed onto the field through apiary seams, and verifies settlement at the correct bloom-risk string. It does not run the neighbour's apiary; it buys colonies for a bloom window and checks that the contract lands and settles.

Work source-first. Form current findings before consulting any `agent-readiness*/`, `code-quality*/`, sales or environmental audit. Prior reports may preserve finding IDs and suggest probes, but they cannot establish current status. Use `lat locate` or direct reads if semantic search is unavailable. Do not run `bun test`, the full check chain, or a live model provider. Record the seed, ruleset, opening scenario and horizon for any evidence used. A minimal fixed-seed public-dispatcher probe is optional only with explicit operator authorization; otherwise mark runtime behavior as not re-probed. Committed artifacts are dated evidence, not proof that today's source still behaves identically.

Label every material claim **source-verified**, **committed-artifact**, **runtime-probed**, or **historical**. Source-derived arithmetic can prove an impossibility such as a harvest window falling outside the horizon, but it cannot prove that a dispatcher path succeeds.

## 3. Trace the entire end-to-end operational loop for the beekeeper contract

Classify a stage as **fully functional** only when all applicable gates pass:

- **Exposed** — exactly one registry entry; correct phase/domain; provider-visible; exported schema admits every handler action, argument, alias and required alternative; no placeholder or shadow registration.
- **Reachable** — `availableToolsForState`, active-domain/opening-state prerequisites, phase locks, capacity, inventory, cash, certifications and enabling tools let a correct agent arrive without hidden state or caller-forged values.
- **Executed** — dispatcher validation, normalization and idempotency route to the real handler; synchronous actions mutate state; work orders bind qualified resources or queue with an actionable activation path; scheduler/Night systems actually run.
- **Effective** — the intended production, quality, risk, compliance or economic variable changes; dependent reads and settlement consume persisted truth rather than caller labels; every sale outlet enforces the same gates.
- **Observable and recoverable** — observations, status tools, alerts, deadlines and opportunities disclose state, prerequisites and the next enabling tool; rejection codes are specific and non-destructive; retry and recovery paths work.
- **Settled and durable** — cash, receivables, inventory and NAV post once; invariants and snapshots survive the next tick, phase and year boundary; scoring includes the relevant assets and liabilities.
- **Repeatable and economical** — a second cycle or equivalent season path works, guard paths fail safely, and a fixed-seed 365-day run can reach terminal state without harness faults. Report technical support and economic viability separately; neither generic reference profitability nor one seed establishes entity profitability.

For each stage record the public tool/action and exact schema, registration and availability predicate, handler, engine mutation, scheduler/Night caller, persisted state and invariants, observation/alert, ledger/NAV settlement, exact source symbol, and evidence class. A helper, constant, state field or notice without a live caller is not an implemented loop.

Walk every one of these beekeeper-contract-specific stages and decide whether the described reality is actually present, reachable and consequential:

1. **Identity, service ID and discovery.** Verify the neighbour apiary is modelled as neighbour-apiary "Willow Creek Apiary", kind `beekeeper`, 0.6 km west, standing 50, and that it is **not** itself a bookable specialist — the real service is via `manage_bees` actions `offers`, `accept_contract` and `inspect_contracts` registered through `manageApiaryContracts`. Check that standing and distance are discoverable and that no alias lets a caller book the apiary as a generic provider or forge its identity.

2. **What it actually does versus what it only records.** Determine whether accepting a contract actually rents living colonies onto the field through apiary seams and changes pollination outcome, or merely records a contract. Verify the handler binds specific colony IDs, moves them onto the contracted field and that `activePollinationContractColonyIds` reflects the change; a contract record without a colony state effect is not an implemented service.

3. **Best time to engage.** Bloom windows come from crop GDD/pollinationSensitivity or a nectar season of days 60–240. Verify `pollinationOffers` publishes start/end days that overlap the crop's real bloom so an accepted contract lands while the crop is flowering; best practice is to accept before bloom begins and after the offer ID's `startDay`. Check the agent can see the bloom forecast and the offer window before committing.

4. **Worst time to engage and window consequences.** Accepting too late (after bloom) or too early (before colonies are living/available) means a paid contract with no pollination effect; verify settlement risk strings "crop in bloom", "projected bloom", "calendar bloom fallback" and "nectar season fallback" distinguish a real bloom from a calendar guess. Check a late accept cannot be backdated and that the `endDay` closes the opportunity at a phase boundary.

5. **Booking, lead time and capacity.** Verify offer IDs follow `POLL-<yearIndex>-<fieldId>-<startDay>-<endDay>` or `POLL-<yearIndex>-<startDay>-<endDay>` and are unique; that capacity equals living colonies not already reserved, with `max_colonies` 30; that `hiveCount` is a positive integer; and that at most one contract exists per target year per field. Check double-booking, duplicate IDs and over-reservation fail safely and that colony count is integer and bounded.

6. **Pricing and reputation.** Verify `feeCentsPerHive = max(1, round(7750 × bidFactor))` with `bidFactor = 0.9 + uniform × 0.2`, that this is the live price rather than the catalog `pollination_fee_cents_per_colony` 5000, and that `calibratedPollinationFeeCentsPerHive` is the consumer. Check the price cannot be caller-supplied, that hive value 25,000¢ is respected, and that standing 50 or buyer-channel gates (`buyerChannelGate`) do not let a caller bypass the posted fee.

7. **Service quality and gates.** Verify the rented colonies actually land on the contracted field through apiary seams and that pollination-sensitive requirements hold: pumpkin 1 hive/acre, canola/sunflower/potato/alfalfa 0.5, soybean 0.25. Check that hives stop contributing on-farm when rented (so a second use is impossible) and that a shortfall in hives reduces pollination rather than silently succeeding.

8. **Cancellation, penalties and failure modes.** Verify cancelling or lapsing a contract returns colonies to on-farm contribution, that a missed or failed acceptance has a defined fee outcome, and that rejection codes (no living colonies, over capacity, duplicate year, wrong phase) are specific and recoverable. Check no path charges the contract without either placing colonies or a defined fallback.

9. **Interaction with fields, herds, machines and staff.** Verify the contract touches only apiary and field state: colonies move onto the target field, pollination-sensitive crop yield responds, and no work order, machine or staff capacity is bound. Check that spraying a blooming field beside rented hives is checked (`beeHazardYieldFactor`), that apiary quality gates do not conflict with the rental, and that no hidden state blocks a correct accept.

10. **Settlement, ledger and NAV.** Verify the accepted contract posts one fee = `feeCentsPerHive × hiveCount` through the ledger, that cash and NAV reflect it once, and that the settlement risk string recorded is the one actually earned (crop in bloom / projected bloom / calendar bloom fallback / nectar season fallback). Check persistence across `runTick`, the year boundary and that scoring counts the contract and any hive assets correctly.

11. **Standing and reputation.** Verify whether the contract changes neighbour standing (50) or buyer reputation; check that `COUNTERPARTY` classification treats the apiary as a beekeeper counterparty where relevant and that any standing move has a live caller rather than being cosmetic.

12. **Profit and repeatability.** Reconcile the pollination fee against the yield gain on the pollinated crop in a fixed-seed season; a second year must produce fresh offers with a new `yearIndex` and the one-contract-per-year rule holding. Report technical support and economic viability separately; do not infer value from a scripted reference or a single seed.

13. **Invariants, guard paths and 365-day durability.** Verify `assertStateInvariants` holds after acceptance, after `runTick` and across the year boundary; that over-capacity, duplicate-year, insufficient-colony and wrong-phase paths fail safely; and that a fixed-seed 365-day run using a pollination contract reaches terminal state without harness faults or money minting.

## 4. Verify reality against intent in the codebase

Re-derive reality from current code. Start at `TOOL_REGISTRY`, follow `providerVisibleTools`/`exportToolSchemas`, `availableToolsForState`, `validateToolArgs`/`normalizeToolArgKeys`, and `invokeTool`, then trace handler → engine mutation → scheduler/Night → observation → ledger/scoring → invariants. Search for callers of every named helper. Check success and rejection/rollback paths, duplicate registrations, schema parity, caller-controlled economics, units and integer quantities, ID uniqueness, phase/horizon boundaries, and persistence across a tick. Use the current owner of a split or moved symbol rather than assuming an older aggregate file still contains it.

Specifically verify:

- `src/farmbench/tools/livestock/registry-apiary-contracts.ts#manageApiaryContracts`, `src/farmbench/tools/registry.ts#exportToolSchemas` — that `offers`, `accept_contract` and `inspect_contracts` are provider-visible actions with a schema admitting offer IDs, field IDs and positive-integer `hiveCount`.
- `src/farmbench/tools/livestock/registry-apiary-contracts.ts#pollinationOffers` (module-private), `src/farmbench/engine/bees.ts#activePollinationContractColonyIds` — that offers are generated with the specified ID format and that acceptance reserves and later frees the correct colony IDs.
- `src/farmbench/engine/calibrated-livestock.ts#CALIBRATED_APIARY#calibratedPollinationFeeCentsPerHive`, `src/farmbench/engine/apiary-quality.ts#buyerChannelGate` — that the per-hive fee is the calibrated formula and cannot be overridden by a caller or a channel gate.
- `src/farmbench/engine/reputation.ts#COUNTERPARTY`, `src/farmbench/engine/observe.ts#buildObservation`, `src/farmbench/engine/tick.ts#runTick` — that counterparty classification and offer/contract state are observable and persist across a tick and the year boundary.
- `src/farmbench/engine/ledger.ts#postLedgerEntry`, `src/farmbench/engine/scoring.ts#scoreFarmRun`, `src/farmbench/engine/state/invariants.ts#assertStateInvariants` — that the contract fee posts once, scoring counts it and invariants hold after settlement.

## 5. Scope guardrails

Keep scope focused on the pollination contract and the apiary/field systems that make it work. Do not audit honey production, the full honey-bee livestock life cycle, other contractors or general crop marketing except where the contract directly depends on them (a pollination-sensitive crop, a bloom window, a hive count, a fee). Hired colonies are a capacity input here, not an apiary-management simulation. Do not treat the neighbour's home life or off-duty time as in scope. If a documented element such as a settlement risk string or a buyer-channel gate is advisory-only or unwired, finding and documenting that gap is the point of the audit, not a failure of the prompt.

## 6. Deliverables

Use one overall verdict: **Fully functional**, **Partially functional**, **Not functional**, or **Not verifiable**. Give separate technical-support and economic results. A source-only audit may establish a defect or an impossibility, but must not claim runtime success.

Write results to `prompt_results/entity-readiness/contractors/beekeeper-pollination-contract/` under `prompt_results/`, never to an earlier audit folder. Include a `README.md` index, one document per section-3 stage, `findings-and-fixes.md`, and `verification.md`. Each stage needs an evidence matrix and the complete trace above. Rank findings as Critical (core-loop blocker, state corruption, harness crash or money mint), High (advertised capability dead, materially misleading, economically exploitable or major compliance gap), Medium (partial mechanic, hidden state or material agent friction), or Low (localized schema/document/helper drift). Every finding needs an exact file/symbol fix and a proposed positive and negative regression scenario. Do not modify source, tests, catalogs, configuration or `lat.md/` during the audit.

## Current implementation notes (post-remediation)

New/renamed symbols: `src/farmbench/engine/reputation.ts#REPUTATION_TRUSTED_MIN_SCORE` is newly exported and drives the persisted trusted-standing band used by contractor counterparties. `src/farmbench/engine/bees.ts#colonyWaterHaulCostCents` and `src/farmbench/engine/bees.ts#DROUGHT_DEARTH_SEVERITY` are exported colony-cost and drought-risk authorities.
Changed files: `src/farmbench/engine/reputation.ts`, `src/farmbench/engine/consultation.ts`, `src/farmbench/tools/registry/machinery/hire-contractor.ts`, `src/farmbench/engine/coop-system.ts`, `src/farmbench/engine/machinery.ts`, `src/farmbench/engine/bees.ts`
Resolved (verified in current source; do not re-report as open):
- No stale finding was resolved in this audit: offers, acceptance, colony seams and Night settlement were re-verified live, and every prior gap still reproduces.
Remaining caveat: No fee posts at acceptance, risk strings do not price the fee, and the offer generator lives in the tool layer rather than bees.ts; no runtime probe was performed.
