# Prompt: The elevator buyer (FarmBench individual-entity audit)

You are auditing FarmBench for agentic readiness under **one narrow stakeholder: the "Elevator/buyer staff"** — the `COUNTERPARTY.elevator` behind the `spot_elevator` ("Local elevator spot") channel, its slots and its settlement. This is not a whole-farm marketing strategy, a generic buyer guide, a co-op audit, or a season simulation. The question is whether this **one buyer counterparty** is simulated end to end: its reputation key, its operating hours and contested slots, haul booking queues, dockage, moisture shrink and grade haircuts, its settlement ticket and receipt/payment, its negotiation profile, and the fact that no named buyer person ID exists in the catalog. Everything about the elevator buyer that a benchmark farmer would need to reason about is in scope; everything that is not the buyer is out of scope except where a sale directly depends on it.

## 1. Read the design docs first, and only these

Read all non-test Markdown files directly under `lat.md/` (exclude `lat.md/tests/**` and `lat.md/.cache/**`), plus root `README.md` and `CHANGELOG.md`. Treat `lat.md/tool-catalog.md`, `lat.md/tool-plumbing.md` and `lat.md/tools.md` as the current implementation map; do not read `plans/` or `deferred/` to establish current status.

Focus especially on:

- `lat.md/marketing-channels.md#Elevator and freight` — `spot_elevator`, handling cents, operating hours, slot contention and booking queues.
- `lat.md/crops.md#Crop quality and rotation memory`, `lat.md/crops.md#Yield and harvest` — Dockage, moisture shrink, grade haircuts and `buyerDispositionForMoisture`.
- `lat.md/finance.md` — Settlement tickets, receivables, payment and NAV.
- `lat.md/community-welfare.md#Counterparty reputation`, `lat.md/enterprise-economics.md#Options and negotiation` — Buyer counterparty key, relationship weight and contract terms.
- `lat.md/community-welfare.md#Community standing`, `lat.md/events-markets.md` — NPC farm competition for slots and buyer events.
- `lat.md/tool-catalog.md`, `lat.md/tool-domains.md`, `lat.md/tool-plumbing.md` — `get_elevator_slots`, scheduling and sale tools, schemas, fallbacks and deadlines.

From these documents first, understand how the world, the four-phase/365-day phase clock, elevator slots, grading and settlement and the public tool surface are supposed to work, and what a complete, workable elevator sale is supposed to be able to do.

## 2. Adopt the persona

Adopt the perspective of an AI agent actually playing a full 365-day season through tool calls, selling grain through the local elevator. Choose and record a fixed seed, ruleset, opening scenario and horizon; do not assume seed 1 profitability or generic reference profitability proves this buyer works. The agent reads `get_elevator_slots`, books a haul within `ELEVATOR_OPERATING_HOURS_PER_DAY`, delivers grain that is graded and docked, sees `buyerDispositionForMoisture`, pays the 3¢/bu handling (`ELEVATOR_HANDLING_CENTS_PER_BU`), collects a `buildSettlementTicket` receipt and payment, negotiates under `neg-buyer-standard`, and contends with NPC farms for the same slots. It treats the buyer staff strictly as a working counterparty with no home-life dimension and flags the missing named person ID.

Work source-first. Form current findings before consulting any `agent-readiness*/`, `code-quality*/`, sales or environmental audit. Prior reports may preserve finding IDs and suggest probes, but they cannot establish current status. Use `lat locate` or direct reads if semantic search is unavailable. Do not run `bun test`, the full check chain, or a live model provider. Record the seed, ruleset, opening scenario and horizon for any evidence used. A minimal fixed-seed public-dispatcher probe is optional only with explicit operator authorization; otherwise mark runtime behavior as not re-probed. Committed artifacts are dated evidence, not proof that today's source still behaves identically.

Label every material claim **source-verified**, **committed-artifact**, **runtime-probed**, or **historical**. Source-derived arithmetic can prove an impossibility such as a harvest window falling outside the horizon, but it cannot prove that a dispatcher path succeeds.

## 3. Trace the entire end-to-end operational loop for the elevator buyer

Classify a stage as **fully functional** only when all applicable gates pass:

- **Exposed** — exactly one registry entry; correct phase/domain; provider-visible; exported schema admits every handler action, argument, alias and required alternative; no placeholder or shadow registration.
- **Reachable** — `availableToolsForState`, active-domain/opening-state prerequisites, phase locks, capacity, inventory, cash, certifications and enabling tools let a correct agent arrive without hidden state or caller-forged values.
- **Executed** — dispatcher validation, normalization and idempotency route to the real handler; synchronous actions mutate state; work orders bind qualified resources or queue with an actionable activation path; scheduler/Night systems actually run.
- **Effective** — the intended production, quality, risk, compliance or economic variable changes; dependent reads and settlement consume persisted truth rather than caller labels; every sale outlet enforces the same gates.
- **Observable and recoverable** — observations, status tools, alerts, deadlines and opportunities disclose state, prerequisites and the next enabling tool; rejection codes are specific and non-destructive; retry and recovery paths work.
- **Settled and durable** — cash, receivables, inventory and NAV post once; invariants and snapshots survive the next tick, phase and year boundary; scoring includes the relevant assets and liabilities.
- **Repeatable and economical** — a second cycle or equivalent season path works, guard paths fail safely, and a fixed-seed 365-day run can reach terminal state without harness faults. Report technical support and economic viability separately; neither generic reference profitability nor one seed establishes entity profitability.

For each stage record the public tool/action and exact schema, registration and availability predicate, handler, engine mutation, scheduler/Night caller, persisted state and invariants, observation/alert, ledger/NAV settlement, exact source symbol, and evidence class. A helper, constant, state field or notice without a live caller is not an implemented loop.

Walk every one of these elevator-buyer-specific stages and decide whether the described reality is actually present, reachable and consequential:

1. **Identity, role and reachability — flag the missing person ID.** Verify `COUNTERPARTY.elevator` exists as the reputation key and that `get_reputation` exposes it. Critically, confirm whether **no named buyer person ID exists in the catalog**: if the farmer can only address an abstract `elevator` key with no concrete buyer staff entity, flag that as a material reachability gap. Verify the `spot_elevator` channel ("Local elevator spot") is provider-visible, that `get_elevator_slots` is exposed, and that `counterpartyKind` classifies the buyer correctly.

2. **Best and worst relations and sale assignment.** Best relations are high standing, on-time deliveries, conforming grain and early slots; worst relations are low standing, wet or docked grain, late delivery and lost slots. Verify standing changes the price and terms the buyer offers and that a poor relationship produces worse terms or refusals rather than the same deal. Confirm the `neg-buyer-standard` profile is the one selected for this counterparty and that the sale tools route to it.

3. **Standing as the gating credential, and reputation.** Verify `get_reputation` reports elevator standing and that the sale handler reads the `COUNTERPARTY.elevator` key. Check that standing is bounded and persisted, that it shifts price/terms within a published band, and that no caller can inject standing or override the buyer's price.

4. **Operating hours, slots and capacity — the buyer's schedule.** Verify `ELEVATOR_OPERATING_HOURS_PER_DAY` bounds when deliveries can be received and that `get_elevator_slots` publishes real, finite slots contested with NPC farms. Check that `buyerDispositionForMoisture` gates acceptance of wet grain, that a slot cannot be double-booked or caller-forged, and that an out-of-hours or dry-slot delivery is rejected with a specific, recoverable code. Treat hours and slot contention as the buyer's scheduling and capacity limits.

5. **Task assignment, review and delegation.** Verify a sale or haul booking validates the lot, slot and counterparty before mutating inventory and cash, and that `ORG_OWNER_ID` governs who may commit the farm. Check that a rejected delivery rolls back without minting cash or losing the lot, that alias keys normalize, and that no caller-supplied price or grade overrides `buildSettlementTicket`.

6. **Payroll analogue: receipt, payment and settlement.** Verify `buildSettlementTicket` produces the authoritative receipt and payment, that the 3¢/bu `ELEVATOR_HANDLING_CENTS_PER_BU` is applied, and that cash and receivables post once through `postLedgerEntry` and appear in `scoreFarmRun`. Check that a ticket cannot be replayed for double payment and that dockage, shrink and grade haircuts are all reflected in the settled amount.

7. **Safety and compliance analogue: moisture, dockage and grade haircuts.** Verify `buyerDispositionForMoisture` and the grade table produce real haircuts and rejections, that moisture shrink and dockage reduce settled bushels or price, and that a sample-grade or out-of-condition lot cannot pass as a clean one. Check that these gates persist on the settlement and are observable to the agent before delivery.

8. **Performance, coaching and autonomy.** Verify the agent can see standing, slot availability, hours and a next enabling action (book a slot, dry the lot, regrade, renegotiate). Check that consistent conforming deliveries improve standing and terms, that the buyer's autonomy (accept, dock, reject, price) is simulated, and that a rejected lot does not silently recover into cash.

9. **Specific duties: haul booking queues and contested slots.** Verify haul booking is a real queue with fair ordering and a capacity ceiling, that NPC farms compete for the same slots, and that slot allocation reaches the ledger through `buildSettlementTicket`. Check that a queued haul has an actionable activation path and that queue position and deadlines are observable.

10. **Interaction with the co-op, neighbour and diseases of grading.** Verify `spot_elevator` enforces the same grade, dockage and moisture truth as the `coop_contract` channel, so no outlet pays a caller-supplied premium. Confirm neighbour and NPC deliveries are graded identically, and that buyer standing does not let a caller bypass the quality gates applied to the player.

11. **Failure modes.** Confirm the named failures are real and consequential: a wet-lot rejection, a lost or double-booked slot, an out-of-hours delivery, an excessive dock or grade haircut, a replayed ticket and the missing named buyer ID. For each, verify the guard path fails safely — no cash mint, no duplicated receipt, no silently reset standing — and that recovery is actionable through a public tool.

12. **Economics, invariants and repeatability.** Reconcile a fixed-seed 365-day run through handling, dockage, shrink, grade haircuts, freight and buyer-standing price effects into `postLedgerEntry`, `scoreFarmRun` and `assertStateInvariants`. Repeat a second sale cycle to prove standing, slots and ticket state are durable, and prove guard paths fail safely. Report technical support and economic viability separately; do not infer buyer profitability from the scripted reference or one seed.

13. **Slot and ticket durability across ticks.** Verify a booked slot and an issued settlement ticket survive the next tick and the year boundary without replay or duplication, that `assertStateInvariants` rejects a second payment on the same ticket, and that the `neg-buyer-standard` boundary of 4 rounds, a 1.5%/1% concession, a 20% relationship weight, a 10% reservation spread and a 5-day expiry is published in observations and recoverable when missed.

## 4. Verify reality against intent in the codebase

Re-derive reality from current code. Start at `TOOL_REGISTRY`, follow `providerVisibleTools`/`exportToolSchemas`, `availableToolsForState`, `validateToolArgs`/`normalizeToolArgKeys`, and `invokeTool`, then trace handler → engine mutation → scheduler/Night → observation → ledger/scoring → invariants. Search for callers of every named helper. Check success and rejection/rollback paths, duplicate registrations, schema parity, caller-controlled economics, units and integer quantities, ID uniqueness, phase/horizon boundaries, and persistence across a tick.

Specifically verify:

- `src/farmbench/engine/elevator.ts#buildSettlementTicket`, `src/farmbench/engine/elevator.ts#buyerDispositionForMoisture`, `src/farmbench/engine/elevator.ts#ELEVATOR_HANDLING_CENTS_PER_BU`, `src/farmbench/engine/elevator.ts#ELEVATOR_OPERATING_HOURS_PER_DAY` — that ticket, moisture gate, handling and hours are live and consumed.
- `src/farmbench/engine/reputation.ts#COUNTERPARTY`, `src/farmbench/engine/negotiation.ts#counterpartyKind`, `src/farmbench/tools/registry/advanced-systems.ts#negotiationToolEntries` — that the buyer key, profile and negotiation tools are live and no named person ID is assumed.
- `src/farmbench/tools/registry/foundation.ts#foundationToolEntries` (`get_elevator_slots`, aliased from community by `communityElevatorSlotEntry`), `src/farmbench/catalog/community.ts#loadCommunityCatalog` — that `get_elevator_slots` is exposed and slot contention with NPC farms is confirmed.
- `src/farmbench/engine/observe.ts#buildObservation`, `src/farmbench/engine/tick.ts#runTick` — that slots, hours, deadlines and queue state are observable and advance on the clock.
- `src/farmbench/engine/ledger.ts#postLedgerEntry`, `src/farmbench/engine/scoring.ts#scoreFarmRun`, `src/farmbench/engine/state/invariants.ts#assertStateInvariants` — that settlement, receivables and NAV post once and survive the next tick and year boundary.

## 5. Scope guardrails

Keep scope focused on the elevator buyer as a **working counterparty and sale outlet only**. Workers and counterparties turn up for work on time and disappear at the end of the day; there is no home life, housing, family or off-duty simulation, and no social relationship with buyer staff — that boundary is not a gap to report. Do not audit crop production, machinery, co-op strategy or other stakeholders except where a sale directly depends on grading, a slot, a haul or a settlement. If a mechanic is documented but advisory-only or unwired, finding and documenting that gap is the point of the audit, not a failure of the prompt.

## 6. Deliverables

Use one overall verdict: **Fully functional**, **Partially functional**, **Not functional**, or **Not verifiable**. Give separate technical-support and economic results. A source-only audit may establish a defect or an impossibility, but must not claim runtime success.

Write results to `prompt_results/entity-readiness/workers/elevator-buyer/` under `prompt_results/`, never to an earlier audit folder. Include a `README.md` index, one document per section-3 stage, `findings-and-fixes.md`, and `verification.md`. Each stage needs an evidence matrix and the complete trace above. Rank findings as Critical (core-loop blocker, state corruption, harness crash or money mint), High (advertised capability dead, materially misleading, economically exploitable or major compliance gap), Medium (partial mechanic, hidden state or material agent friction), or Low (localized schema/document/helper drift). Every finding needs an exact file/symbol fix and a proposed positive and negative regression scenario. Do not modify source, tests, catalogs, configuration or `lat.md/` during the audit.

## Current implementation notes (post-remediation)

New/renamed symbols: `src/farmbench/engine/delegation.ts#FOREMAN_CRITICAL_OVERRIDE_MIN_SCORE`, `src/farmbench/engine/workforce.ts#MAX_SPEND_AUTHORITY_CENTS`, `src/farmbench/engine/reputation.ts#regulatorStandingView`, `src/farmbench/engine/work-windows.ts#workWindowGateForOrder`.
Changed files: `src/farmbench/engine/workforce.ts`, `src/farmbench/engine/delegation.ts`, `src/farmbench/engine/reputation.ts`, `src/farmbench/engine/labor-system.ts`, `src/farmbench/engine/work-windows.ts`, `src/farmbench/engine/scheduler/capacity.ts`, `src/farmbench/engine/community.ts`.
Resolved in current source (do not re-report as open):
- Audit now-fixed items hold: per-role wage bands, the overtime multiplier, `orderHours = 0` at Night, named-lessor standing in NAV, supplier/buyer standing, and certification gates.
- FOR-01 is refined by `FOREMAN_CRITICAL_OVERRIDE_MIN_SCORE`: a high-scoring foreman can override a failed critical review instead of owner-only.
- `MAX_SPEND_AUTHORITY_CENTS` bounds delegated spend and `regulatorStandingView` publishes standing on the observation path.
Remaining caveat: ELEV-H1 (a negotiated sale settles without the lien, food-safety or severe-moisture gates), ELEV-M1 (no named buyer person entity exists in any catalog; the buyer is only the `elevator`/`elevator-staff` id string), ELEV-M2 (the matrix preview prints a moisture discount settlement never charges), ELEV-L1..L4 remain open in the matching audit; re-verify before closing. No runtime probe was performed.
