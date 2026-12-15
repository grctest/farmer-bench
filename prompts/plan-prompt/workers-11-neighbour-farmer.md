# Prompt: The neighbour farmer (FarmBench individual-entity audit)

You are auditing FarmBench for agentic readiness under **one narrow stakeholder: `neighbour-hansen`, the "Hansen Family Farm" neighbour, and its distinct NPC farm `npc-hansen`**. This is not a whole-community strategy, a general reputation guide, a cooperative or elevator audit, or a season simulation. The question is whether this **one relationship and its neighbouring farm** are simulated end to end: the catalog identity and standing, how the agent discovers and trades with it, best and worst relations, how standing moves prices and terms and access to shared elevator slots, what a drift complaint does to standing and future dealing, equipment lend/borrow and donation paths, and the boundary that this is a working-neighbour relationship with no home-life component. Everything about the Hansen neighbour that a benchmark farmer would need to reason about is in scope; everything that is not this neighbour is out of scope except where a neighbour action directly depends on it.

## 1. Read the design docs first, and only these

Read all non-test Markdown files directly under `lat.md/` (exclude `lat.md/tests/**` and `lat.md/.cache/**`), plus root `README.md` and `CHANGELOG.md`. Treat `lat.md/tool-catalog.md`, `lat.md/tool-plumbing.md` and `lat.md/tools.md` as the current implementation map (`agent-readiness.md`, `remediation-state.md`, `code-quality-improvements.md` and `navigation.md` are absent from this checkout); do not read `plans/` or `deferred/` to establish current status.

Focus especially on:

- `lat.md/community-welfare.md#Community standing` — Neighbour catalog, neighbour state, standing bands, complaints, drift, lend/borrow and donations.
- `lat.md/community-welfare.md#Counterparty reputation`, `lat.md/enterprise-economics.md#Options and negotiation` — Counterparties, relationship weight and buyer/neighbour terms.
- `lat.md/marketing-channels.md#Elevator and freight` — Spot and contract channels, shared elevator slots and contested capacity.
- `lat.md/events-markets.md`, `lat.md/finance.md` — NPC farm behaviour, trade settlement, receivables and NAV.
- `lat.md/crop-operations.md` — Drift-generating spray decisions and buffer/notification duties toward a neighbour.
- `lat.md/tool-catalog.md`, `lat.md/tool-domains.md`, `lat.md/tool-plumbing.md` — `get_community`, `get_reputation`, `trade_with_neighbour`, complaint and donation tools, schemas and fallbacks.

From these documents first, understand how the world, the four-phase/365-day phase clock, neighbour standing, NPC farm behaviour and the public tool surface are supposed to work, and what a complete, workable neighbour relationship is supposed to be able to do.

## 2. Adopt the persona

Adopt the perspective of an AI agent actually playing a full 365-day season through tool calls, managing the relationship with the Hansen Family Farm next door. Choose and record a fixed seed, ruleset, opening scenario and horizon; do not assume seed 1 profitability or generic reference profitability proves this relationship works. The agent reads `get_community` and `get_reputation`, identifies `neighbour-hansen` (kind farm, 160 acres, corn, 0.8 km north, standing 50) and the separate NPC farm `npc-hansen` (640 acres, NAV 420000000¢, corn/soybean/winter_wheat, 3 crew, 6 machines, 35% contractor capacity, conservative behaviour), keeps relations high, notifies before spraying, borrows and lends equipment, donates when appropriate, trades on standing-adjusted terms, contests shared elevator slots fairly, and repairs any complaint it causes. It treats the neighbour strictly as working capacity and counterparty, not as a social or family relationship.

Work source-first. Form current findings before consulting any `agent-readiness*/`, `code-quality*/`, sales or environmental audit. Prior reports may preserve finding IDs and suggest probes, but they cannot establish current status. Use `lat locate` or direct reads if semantic search is unavailable. Do not run `bun test`, the full check chain, or a live model provider. Record the seed, ruleset, opening scenario and horizon for any evidence used. A minimal fixed-seed public-dispatcher probe is optional only with explicit operator authorization; otherwise mark runtime behavior as not re-probed. Committed artifacts are dated evidence, not proof that today's source still behaves identically.

Label every material claim **source-verified**, **committed-artifact**, **runtime-probed**, or **historical**. Source-derived arithmetic can prove an impossibility such as a harvest window falling outside the horizon, but it cannot prove that a dispatcher path succeeds.

## 3. Trace the entire end-to-end operational loop for the neighbour farmer

Classify a stage as **fully functional** only when all applicable gates pass:

- **Exposed** — exactly one registry entry; correct phase/domain; provider-visible; exported schema admits every handler action, argument, alias and required alternative; no placeholder or shadow registration.
- **Reachable** — `availableToolsForState`, active-domain/opening-state prerequisites, phase locks, capacity, inventory, cash, certifications and enabling tools let a correct agent arrive without hidden state or caller-forged values.
- **Executed** — dispatcher validation, normalization and idempotency route to the real handler; synchronous actions mutate state; work orders bind qualified resources or queue with an actionable activation path; scheduler/Night systems actually run.
- **Effective** — the intended production, quality, risk, compliance or economic variable changes; dependent reads and settlement consume persisted truth rather than caller labels; every sale outlet enforces the same gates.
- **Observable and recoverable** — observations, status tools, alerts, deadlines and opportunities disclose state, prerequisites and the next enabling tool; rejection codes are specific and non-destructive; retry and recovery paths work.
- **Settled and durable** — cash, receivables, inventory and NAV post once; invariants and snapshots survive the next tick, phase and year boundary; scoring includes the relevant assets and liabilities.
- **Repeatable and economical** — a second cycle or equivalent season path works, guard paths fail safely, and a fixed-seed 365-day run can reach terminal state without harness faults. Report technical support and economic viability separately; neither generic reference profitability nor one seed establishes entity profitability.

For each stage record the public tool/action and exact schema, registration and availability predicate, handler, engine mutation, scheduler/Night caller, persisted state and invariants, observation/alert, ledger/NAV settlement, exact source symbol, and evidence class. A helper, constant, state field or notice without a live caller is not an implemented loop.

Walk every one of these neighbour-farmer-specific stages and decide whether the described reality is actually present, reachable and consequential:

1. **Identity, role and reachability.** Verify `loadCommunityCatalog` loads `neighbour-hansen` with kind `farm`, 160 acres, `crop_id = corn`, 0.8 km north and initial standing 50, that `findNeighbour` resolves it uniquely, and that `get_community` exposes it. Verify `createNeighbourState` initialises standing and that the NPC farm `npc-hansen` is a distinct entity with NAV 420000000¢, 3 crew, 6 machines and 35% contractor capacity. Check the two are never conflated — the neighbour is a relationship and the NPC is a simulated competitor — and that the role is reachable without hidden prerequisites.

2. **Best and worst relations and assignment of trades.** Best relations are high standing, reliable notification, fair dealing and reciprocal lend/borrow; worst relations are low standing, repeated drift complaints and one-sided demands. Verify `communityStandingBand` maps standing to a visible band, that the band and standing change trade availability, pricing and terms through `trade_with_neighbour`, and that a low-standing farmer faces worse terms or refusals rather than the same deal. Confirm both `neighbour-hansen` and `npc-hansen` participate with distinct, visible behaviour.

3. **Standing as the gating credential, and reputation.** Verify `COUNTERPARTY` includes the relevant elevator keys (and check whether the neighbour has a counterparty key of its own), and that `get_reputation` reflects standing and complaint history. Check that `adjustNeighbourStanding` moves standing through a bounded, persisted delta and that `counterpartyKind` classifies the farm correctly. Confirm no caller can set standing arbitrarily, that standing changes are observable, and that there is no hidden "friendship" credential — the relationship is purely a working standing value.

4. **Shared capacity, elevator slots and fatigue of capacity.** Verify shared elevator slots are contested between the player and NPC farms including `npc-hansen`, and that standing or booking order affects access rather than a free-for-all. Check that the NPC's 35% contractor capacity and 6 machines are real capacity limits, that `buildSettlementTicket` and slot scheduling consume persisted bookings, and that a slot cannot be double-booked or forged. Treat "fatigue" here as capacity exhaustion and queueing of shared resources, not personal rest.

5. **Task assignment, review and delegation of trades.** Verify `trade_with_neighbour` validates the neighbour ID, the goods and quantities and the standing precondition before mutating state, and that the handler — not the caller — determines price and terms. Check that a rejected or invalid trade rolls back without moving inventory or cash, that `ORG_OWNER_ID` governs who may commit the farm, and that equipment lend/borrow is a reviewed transfer with a return obligation rather than a free inventory mint.

6. **Payroll analogue: prices, terms and settlement.** Verify standing-adjusted prices and terms are posted once through `postLedgerEntry` and settle through the normal receivable/cash path. Check that a higher standing demonstrably yields better price or terms within a published band, that a complaint or default worsens them, and that no trade path lets a caller override the standing-derived price.

7. **Safety, complaints and health of the relationship.** Verify `driftComplaintRisk` and `recordNeighbourComplaint` turn a drift event into a persisted complaint that lowers standing via `adjustNeighbourStanding`. Check that `file_complaint` and `respond_to_complaint` tools let both sides raise and resolve complaints with specific rejection codes and a recovery path, that a complaint has economic consequences through worse terms, and that repeated complaints escalate rather than being a log-only notice.

8. **Performance, coaching and autonomy.** Verify the agent can see standing and band and a next enabling action to repair relations (respond to complaint, donate, fair trade). Check that consistent good dealing measurably raises standing and that a repaired relationship restores prices, terms and slot access; a neglected one does not silently recover.

9. **Specific duties: trade, lend/borrow and donation.** Verify `trade_with_neighbour` supports buying and selling with standing-derived terms, that equipment lend and borrow move a real machine between farms with condition and return state, and that `donate` records a genuine transfer with no cash mint. Check that each duty persists state, is observable via `get_community`/`get_reputation`, and settles inventory and cash correctly.

10. **Interaction with the elevator, buyer and co-op.** Verify neighbour standing or NPC competition affects access to the shared elevator and to contested slots, that the neighbour's corn/soybean/wheat production competes in the same channels, and that `buildSettlementTicket` and channel prices are consistent across player and NPC dealing. Confirm the neighbour does not bypass grade, dockage or moisture gates that apply to the player.

11. **Failure modes.** Confirm the named failures are real and consequential: a drift complaint, a standing collapse, a hostile trade refusal, an unreturned borrowed machine and a lost elevator slot. For each, verify the guard path fails safely — no cash mint, no duplicated inventory, no standing silently reset — and that recovery is actionable through a public tool (respond, donate, repay, rebook).

12. **Economics, invariants and repeatability.** Reconcile a fixed-seed 365-day run through trades, lend/borrow, donations, complaint costs and standing-adjusted prices into `postLedgerEntry`, `scoreFarmRun` and `assertStateInvariants`. Repeat a second season to prove standing, complaint history and NPC state are durable, and prove guard paths fail safely. Report technical support and economic viability separately; do not infer relationship profitability from the scripted reference or one seed.

13. **Event-driven durability of the relationship.** Verify that neighbour events — a new complaint, a trade, a lend/borrow return, a donation — actually mutate persisted neighbour state rather than emitting notices, and that `get_community` and `get_reputation` reflect them on the next tick. Check that the 0.8 km distance and corn `crop_id` make the Hansen farm a genuinely adjacent, spray-relevant neighbour, and that standing and complaint history carry across the year boundary into the next season's terms.

## 4. Verify reality against intent in the codebase

Re-derive reality from current code. Start at `TOOL_REGISTRY`, follow `providerVisibleTools`/`exportToolSchemas`, `availableToolsForState`, `validateToolArgs`/`normalizeToolArgKeys`, and `invokeTool`, then trace handler → engine mutation → scheduler/Night → observation → ledger/scoring → invariants. Search for callers of every named helper. Check success and rejection/rollback paths, duplicate registrations, schema parity, caller-controlled economics, units and integer quantities, ID uniqueness, phase/horizon boundaries, and persistence across a tick.

Specifically verify:

- `src/farmbench/catalog/community.ts#loadCommunityCatalog`, `src/farmbench/tools/registry/community.ts#communityToolEntries` — that `neighbour-hansen` is loaded once, correctly kinded and exposed through `get_community`, `trade_with_neighbour`, lend/borrow, `donate` and complaint tools.
- `src/farmbench/engine/community.ts#adjustNeighbourStanding`, `src/farmbench/engine/community.ts#recordNeighbourComplaint`, `src/farmbench/engine/community.ts#driftComplaintRisk` — that standing, complaints and drift have live callers and bounded persistence.
- `src/farmbench/engine/reputation.ts#COUNTERPARTY`, `src/farmbench/engine/negotiation.ts#counterpartyKind` — that the neighbour is classified as a counterparty and terms use the right key.
- `src/farmbench/engine/elevator.ts#buildSettlementTicket` — that contested elevator slots and neighbour settlement use persisted truth.
- `src/farmbench/engine/observe.ts#buildObservation`, `src/farmbench/engine/tick.ts#runTick`, `src/farmbench/engine/ledger.ts#postLedgerEntry`, `src/farmbench/engine/scoring.ts#scoreFarmRun`, `src/farmbench/engine/state/invariants.ts#assertStateInvariants` — that neighbour state, inventory and receivables survive the next tick and year boundary.

## 5. Scope guardrails

Keep scope focused on the Hansen neighbour as a **working relationship and neighbouring farm only**. Workers and neighbours turn up for work on time and disappear at the end of the day; there is no home life, housing, family or off-duty simulation, and standing has no home-life component — that boundary is explicit and is not a gap to report. Do not audit the crop catalog, machinery design, marketing strategy or other stakeholders except where a neighbour action directly depends on trade, equipment, a complaint or a shared elevator slot. If a mechanic is documented but advisory-only or unwired, finding and documenting that gap is the point of the audit, not a failure of the prompt.

## 6. Deliverables

Use one overall verdict: **Fully functional**, **Partially functional**, **Not functional**, or **Not verifiable**. Give separate technical-support and economic results. A source-only audit may establish a defect or an impossibility, but must not claim runtime success.

Write results to `prompt_results/entity-readiness/workers/neighbour-farmer/` under `prompt_results/`, never to an earlier audit folder. Include a `README.md` index, one document per section-3 stage, `findings-and-fixes.md`, and `verification.md`. Each stage needs an evidence matrix and the complete trace above. Rank findings as Critical (core-loop blocker, state corruption, harness crash or money mint), High (advertised capability dead, materially misleading, economically exploitable or major compliance gap), Medium (partial mechanic, hidden state or material agent friction), or Low (localized schema/document/helper drift). Every finding needs an exact file/symbol fix and a proposed positive and negative regression scenario. Do not modify source, tests, catalogs, configuration or `lat.md/` during the audit.

## Current implementation notes (post-remediation)

New/renamed symbols: `src/farmbench/engine/community.ts#TOWN_DONATION_MAX_DISTANCE_KM`, `src/farmbench/engine/community.ts#waterSetbackGate`, `src/farmbench/engine/credit.ts#lenderStandingTermFactor`, `src/farmbench/engine/reputation.ts#regulatorStandingView`.
Changed files: `src/farmbench/engine/workforce.ts`, `src/farmbench/engine/delegation.ts`, `src/farmbench/engine/reputation.ts`, `src/farmbench/engine/labor-system.ts`, `src/farmbench/engine/work-windows.ts`, `src/farmbench/engine/scheduler/capacity.ts`, `src/farmbench/engine/community.ts`.
Resolved in current source (do not re-report as open):
- `communityTermsMultiplier` is applied by `trade_with_neighbour` (standing-adjusted terms are real).
- Standing authorities are named exports (`lenderStandingTermFactor`, `regulatorStandingView`).
- `TOWN_DONATION_MAX_DISTANCE_KM` bounds town donations in the community tools.
Remaining caveat: NF-01..NF-06 were still OPEN in the matching audit (no neighbour-notification gate, lend/borrow moves no machine capacity, neighbour not classified as counterparty, no trade standing precondition, farm donations unsupported, advisory water setback). No runtime probe was performed.
