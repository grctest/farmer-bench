# Prompt: The cooperative representative (FarmBench individual-entity audit)

You are auditing FarmBench for agentic readiness under **one narrow stakeholder: the "Prairie Growers Co-op" cooperative representative**, the neighbour `neighbour-coop` and the `coop_contract` marketing channel. This is not a whole-farm marketing strategy, a generic elevator audit, a neighbour-relations guide, or a season simulation. The question is whether this **one co-op relationship** is simulated end to end: its catalog identity and standing, equity and capital calls, patronage, grain delivery obligations, premium and default handling, buyer standing, and the clear boundary that the co-op is not the competing NPC farm `npc-prairie`. Everything about the co-op representative that a benchmark farmer would need to reason about is in scope; everything that is not the co-op is out of scope except where a co-op action directly depends on it.

## 1. Read the design docs first, and only these

Read all non-test Markdown files directly under `lat.md/` (exclude `lat.md/tests/**` and `lat.md/.cache/**`), plus root `README.md` and `CHANGELOG.md`. Treat `lat.md/tool-catalog.md`, `lat.md/tool-plumbing.md` and `lat.md/tools.md` as the current implementation map; do not read `plans/` or `deferred/` to establish current status.

Focus especially on:

- `lat.md/community-welfare.md#Community standing` — Neighbour catalog, `neighbour-coop` kind coop, standing bands and co-op tools.
- `lat.md/marketing-channels.md` — `coop_contract` channel, premiums, delivery obligations and off-take.
- `lat.md/community-welfare.md#Cooperatives`, `lat.md/finance.md` — Equity, capital calls, patronage and cash settlement.
- `lat.md/community-welfare.md#Counterparty reputation`, `lat.md/enterprise-economics.md#Options and negotiation` — Buyer standing, counterparty keys and contract terms.
- `lat.md/events-markets.md` — Capital-call events, patronage distributions and default events.
- `lat.md/tool-catalog.md`, `lat.md/tool-domains.md`, `lat.md/tool-plumbing.md` — Co-op and community tools, schemas, fallbacks and deadlines.

From these documents first, understand how the world, the four-phase/365-day phase clock, co-op membership, delivery contracts and the public tool surface are supposed to work, and what a complete, workable co-op relationship is supposed to be able to do.

## 2. Adopt the persona

Adopt the perspective of an AI agent actually playing a full 365-day season through tool calls, dealing with the Prairie Growers Co-op as both neighbour and marketing channel. Choose and record a fixed seed, ruleset, opening scenario and horizon; do not assume seed 1 profitability or generic reference profitability proves this relationship works. The agent reads `get_community` and `get_reputation`, identifies `neighbour-coop` (kind coop, 4.2 km north, standing 50) and keeps it distinct from the competing NPC `npc-prairie`, joins through `coop_contract`, tracks equity via `coopEquityValueCents`, answers capital calls via `capitalCallCents`, earns patronage at `PATRONAGE_CASH_PCT`, delivers contracted grain, collects premiums and handles defaults and standing, and settles everything through the ledger. It treats the co-op representative strictly as a working counterparty with no home-life dimension.

Work source-first. Form current findings before consulting any `agent-readiness*/`, `code-quality*/`, sales or environmental audit. Prior reports may preserve finding IDs and suggest probes, but they cannot establish current status. Use `lat locate` or direct reads if semantic search is unavailable. Do not run `bun test`, the full check chain, or a live model provider. Record the seed, ruleset, opening scenario and horizon for any evidence used. A minimal fixed-seed public-dispatcher probe is optional only with explicit operator authorization; otherwise mark runtime behavior as not re-probed. Committed artifacts are dated evidence, not proof that today's source still behaves identically.

Label every material claim **source-verified**, **committed-artifact**, **runtime-probed**, or **historical**. Source-derived arithmetic can prove an impossibility such as a harvest window falling outside the horizon, but it cannot prove that a dispatcher path succeeds.

## 3. Trace the entire end-to-end operational loop for the cooperative representative

Classify a stage as **fully functional** only when all applicable gates pass:

- **Exposed** — exactly one registry entry; correct phase/domain; provider-visible; exported schema admits every handler action, argument, alias and required alternative; no placeholder or shadow registration.
- **Reachable** — `availableToolsForState`, active-domain/opening-state prerequisites, phase locks, capacity, inventory, cash, certifications and enabling tools let a correct agent arrive without hidden state or caller-forged values.
- **Executed** — dispatcher validation, normalization and idempotency route to the real handler; synchronous actions mutate state; work orders bind qualified resources or queue with an actionable activation path; scheduler/Night systems actually run.
- **Effective** — the intended production, quality, risk, compliance or economic variable changes; dependent reads and settlement consume persisted truth rather than caller labels; every sale outlet enforces the same gates.
- **Observable and recoverable** — observations, status tools, alerts, deadlines and opportunities disclose state, prerequisites and the next enabling tool; rejection codes are specific and non-destructive; retry and recovery paths work.
- **Settled and durable** — cash, receivables, inventory and NAV post once; invariants and snapshots survive the next tick, phase and year boundary; scoring includes the relevant assets and liabilities.
- **Repeatable and economical** — a second cycle or equivalent season path works, guard paths fail safely, and a fixed-seed 365-day run can reach terminal state without harness faults. Report technical support and economic viability separately; neither generic reference profitability nor one seed establishes entity profitability.

For each stage record the public tool/action and exact schema, registration and availability predicate, handler, engine mutation, scheduler/Night caller, persisted state and invariants, observation/alert, ledger/NAV settlement, exact source symbol, and evidence class. A helper, constant, state field or notice without a live caller is not an implemented loop.

Walk every one of these co-op-specific stages and decide whether the described reality is actually present, reachable and consequential:

1. **Identity, role and reachability — co-op vs competitor.** Verify `loadCommunityCatalog` loads `neighbour-coop` with kind `coop`, 4.2 km north and standing 50, that `findNeighbour` resolves it uniquely, and that `get_community` exposes it. Verify `npc-prairie` is a **separate competing NPC farm**, not the co-op, and that no tool or alias conflates the marketing partner with the competitor. Check the `coop_contract` channel is reachable and provider-visible without hidden prerequisites.

2. **Best and worst relations and channel assignment.** Best relations are high standing, on-time deliveries and paid capital calls; worst relations are missed deliveries, unpaid calls and low standing. Verify `communityStandingBand` maps standing to a visible band and that standing changes the premium, contract access and terms in `coop_contract`. Confirm a low-standing member faces worse terms or exclusion rather than the same deal.

3. **Standing as the gating credential, and buyer standing.** Verify `COUNTERPARTY` includes the co-op/buyer key, `get_reputation` reports buyer standing, and `adjustNeighbourStanding` moves co-op standing through a bounded persisted delta. Check that `counterpartyKind` classifies the co-op correctly, that the contract handler reads standing-derived terms, and that no caller can inject standing or premium arbitrarily.

4. **Capital calls, schedules and capacity.** Verify `capitalCallCents` computes a real obligation that the agent must answer, with a due date and a consequence for missing it. Check that calls are observable, that a missed call reduces equity or standing, and that the co-op's capacity to accept grain is bounded by published limits. Treat call deadlines and delivery windows as the relationship's scheduling and capacity limits.

5. **Task assignment, review and delegation.** Verify a `coop_contract` delivery validates the counterparty, commodity, quantity and standing before mutating state, and that `ORG_OWNER_ID` governs who may commit the farm. Check that a rejected delivery rolls back without moving inventory or minting a premium, that alias keys normalize, and that no caller-supplied premium overrides the contract truth.

6. **Payroll analogue: equity, patronage and settlement.** Verify `coopEquityValueCents` is computed from persisted equity and is included in NAV and `scoreFarmRun`, and that patronage is distributed at `PATRONAGE_CASH_PCT` through `postLedgerEntry`. Check that equity cannot be minted twice, that patronage matches delivered volume, and that cash and receivables settle once.

7. **Safety and compliance analogue: delivery and food-safety gates.** Verify contracted deliveries respect grade, moisture and residue gates the same as any other outlet, and that a quality failure produces a real dock or refusal rather than a log line. Check that delivery obligations and any traceability holds persist and are observable, and that a rejected lot does not become cash.

8. **Performance, coaching and autonomy.** Verify the agent can see standing, equity, calls outstanding and a next enabling action. Check that consistent delivery and paid calls measurably improve standing and terms, that the co-op's autonomy (accept, reject, call, penalise) is simulated, and that a defaulted member does not silently recover.

9. **Specific duties: grain delivery, premium and default.** Verify the co-op channel enforces a real delivery obligation with a premium above spot, that a shortfall or missed delivery triggers a default path with a published penalty, and that the premium is paid only on conforming grain. Check each duty persists state, is observable via community/reputation tools, and settles inventory and cash correctly.

10. **Interaction with the elevator, buyer and neighbour co-op state.** Verify `buildSettlementTicket` and channel settlement treat the co-op consistently with the spot elevator — no bypass of grade, dockage or moisture truth. Confirm the co-op neighbour state and the `coop_contract` channel share the persisted standing, and that the competing `npc-prairie` does not receive the member's terms.

11. **Failure modes.** Confirm the named failures are real and consequential: an unpaid capital call, a missed delivery default, a standing collapse, a wrong-entity confusion with `npc-prairie` and a premium on non-conforming grain. For each, verify the guard path fails safely — no cash mint, no duplicated equity, no silently reset standing — and that recovery is actionable through a public tool.

12. **Economics, invariants and repeatability.** Reconcile a fixed-seed 365-day run through equity, capital calls, patronage, delivery premiums and default penalties into `postLedgerEntry`, `scoreFarmRun` and `assertStateInvariants`. Repeat a second season to prove standing, equity and call history are durable, and prove guard paths fail safely. Report technical support and economic viability separately; do not infer relationship profitability from the scripted reference or one seed.

13. **Event-driven equity and patronage durability.** Verify capital-call and patronage events mutate persisted equity and cash on the next tick, that `get_community` reflects the updated co-op standing, and that the 4.2 km distance makes `neighbour-coop` a real nearby neighbour distinct from the competing `npc-prairie`. Confirm equity and call history carry across the year boundary without reset or duplication.

## 4. Verify reality against intent in the codebase

Re-derive reality from current code. Start at `TOOL_REGISTRY`, follow `providerVisibleTools`/`exportToolSchemas`, `availableToolsForState`, `validateToolArgs`/`normalizeToolArgKeys`, and `invokeTool`, then trace handler → engine mutation → scheduler/Night → observation → ledger/scoring → invariants. Search for callers of every named helper. Check success and rejection/rollback paths, duplicate registrations, schema parity, caller-controlled economics, units and integer quantities, ID uniqueness, phase/horizon boundaries, and persistence across a tick.

Specifically verify:

- `src/farmbench/catalog/community.ts#loadCommunityCatalog`, `src/farmbench/tools/registry/community.ts#communityToolEntries` — that `neighbour-coop` is loaded once, correctly kinded and exposed, and that `npc-prairie` is a distinct competitor.
- `src/farmbench/engine/coop.ts#coopEquityValueCents`, `src/farmbench/engine/coop.ts#capitalCallCents`, `src/farmbench/engine/coop.ts#PATRONAGE_CASH_PCT` — that equity, calls and patronage have live callers and persist to NAV.
- `src/farmbench/engine/community.ts#adjustNeighbourStanding`, `src/farmbench/engine/reputation.ts#COUNTERPARTY`, `src/farmbench/engine/negotiation.ts#counterpartyKind` — that co-op standing and buyer classification drive terms.
- `src/farmbench/engine/elevator.ts#buildSettlementTicket` — that co-op settlement uses the same persisted grade and moisture truth as other outlets.
- `src/farmbench/engine/observe.ts#buildObservation`, `src/farmbench/engine/tick.ts#runTick`, `src/farmbench/engine/ledger.ts#postLedgerEntry`, `src/farmbench/engine/scoring.ts#scoreFarmRun`, `src/farmbench/engine/state/invariants.ts#assertStateInvariants` — that co-op state, receivable and equity survive the next tick and year boundary.

## 5. Scope guardrails

Keep scope focused on the co-op representative as a **working counterparty and marketing channel only**. Workers and counterparties turn up for work on time and disappear at the end of the day; there is no home life, housing, family or off-duty simulation, and no social relationship with the co-op — that boundary is not a gap to report. Do not audit crop production, machinery, general elevator strategy or other stakeholders except where a co-op action directly depends on grain delivery, equity, a capital call or a settlement. If a mechanic is documented but advisory-only or unwired, finding and documenting that gap is the point of the audit, not a failure of the prompt.

## 6. Deliverables

Use one overall verdict: **Fully functional**, **Partially functional**, **Not functional**, or **Not verifiable**. Give separate technical-support and economic results. A source-only audit may establish a defect or an impossibility, but must not claim runtime success.

Write results to `prompt_results/entity-readiness/workers/cooperative-representative/` under `prompt_results/`, never to an earlier audit folder. Include a `README.md` index, one document per section-3 stage, `findings-and-fixes.md`, and `verification.md`. Each stage needs an evidence matrix and the complete trace above. Rank findings as Critical (core-loop blocker, state corruption, harness crash or money mint), High (advertised capability dead, materially misleading, economically exploitable or major compliance gap), Medium (partial mechanic, hidden state or material agent friction), or Low (localized schema/document/helper drift). Every finding needs an exact file/symbol fix and a proposed positive and negative regression scenario. Do not modify source, tests, catalogs, configuration or `lat.md/` during the audit.

## Current implementation notes (post-remediation)

New/renamed symbols: `src/farmbench/engine/delegation.ts#FOREMAN_CRITICAL_OVERRIDE_MIN_SCORE`, `src/farmbench/engine/workforce.ts#MAX_SPEND_AUTHORITY_CENTS`, `src/farmbench/engine/reputation.ts#regulatorStandingView`, `src/farmbench/engine/work-windows.ts#workWindowGateForOrder`.
Changed files: `src/farmbench/engine/workforce.ts`, `src/farmbench/engine/delegation.ts`, `src/farmbench/engine/reputation.ts`, `src/farmbench/engine/labor-system.ts`, `src/farmbench/engine/work-windows.ts`, `src/farmbench/engine/scheduler/capacity.ts`, `src/farmbench/engine/community.ts`.
Resolved in current source (do not re-report as open):
- Audit now-fixed items hold: per-role wage bands, the overtime multiplier, `orderHours = 0` at Night, named-lessor standing in NAV, supplier/buyer standing, and certification gates.
- FOR-01 is refined by `FOREMAN_CRITICAL_OVERRIDE_MIN_SCORE`: a high-scoring foreman can override a failed critical review instead of owner-only.
- `MAX_SPEND_AUTHORITY_CENTS` bounds delegated spend and `regulatorStandingView` publishes standing on the observation path.
Remaining caveat: COOP-H1 (the premium reads `neighbour-coop` standing while `get_reputation` reports the reputation store, and a missed delivery moves only the delivery store), COOP-M1 (delivery does not require a covering same-day booking), COOP-M2 (settlement receipt id is generated but not persisted), COOP-M3 (two published daily capacities for one buyer), COOP-M4..M7 and COOP-L1..L3 remain open in the matching audit; re-verify before closing. No runtime probe was performed.
