# Prompt: The food bank (FarmBench individual-entity audit)

You are auditing FarmBench for agentic readiness under **one narrow stakeholder: the "Milltown Food Bank"**, the neighbour `neighbour-foodbank` and the donation outlet it provides. This is not a whole-farm marketing strategy, a charity-strategy guide, a generic neighbour audit, or a season simulation. The question is whether this **one donation counterparty** is simulated end to end: its catalog identity and standing, the `trade_with_neighbour`/`donate` path, what unsellable but sound produce can be donated, the food-safety and traceability constraints, the standing effects, and the hard boundary that a donation is not a sale and must never mint cash. Everything about the food bank that a benchmark farmer would need to reason about is in scope; everything that is not the food bank is out of scope except where a donation directly depends on it.

## 1. Read the design docs first, and only these

Read all non-test Markdown files directly under `lat.md/` (exclude `lat.md/tests/**` and `lat.md/.cache/**`), plus root `README.md` and `CHANGELOG.md`. Treat `lat.md/tool-catalog.md`, `lat.md/tool-plumbing.md` and `lat.md/tools.md` as the current implementation map; do not read `plans/` or `deferred/` to establish current status.

Focus especially on:

- `lat.md/community-welfare.md#Community standing` — Neighbour catalog, `neighbour-foodbank` kind food_bank, standing bands, donation and trade tools.
- `lat.md/crops.md#Crop quality and rotation memory`, `lat.md/crop-operations.md#Hauling and storage` — Unsellable but sound lots, grade failures, residue and traceability holds.
- `lat.md/finance.md`, `lat.md/marketing-channels.md` — The cash/non-cash boundary between donation and sale channels.
- `lat.md/community-welfare.md#Counterparty reputation` — Counterparty keys, standing effects of donations.
- `lat.md/events-markets.md` — Donation events and standing changes.
- `lat.md/tool-catalog.md`, `lat.md/tool-domains.md`, `lat.md/tool-plumbing.md` — `trade_with_neighbour`, `donate`, schemas, fallbacks and rejection codes.

From these documents first, understand how the world, the four-phase/365-day phase clock, donations, standing and the public tool surface are supposed to work, and what a complete, safe donation to the food bank is supposed to be able to do.

## 2. Adopt the persona

Adopt the perspective of an AI agent actually playing a full 365-day season through tool calls, deciding what to do with produce it cannot sell. Choose and record a fixed seed, ruleset, opening scenario and horizon; do not assume seed 1 profitability or generic reference profitability proves this outlet works. The agent reads `get_community`, identifies `neighbour-foodbank` (kind food_bank, 3.1 km south, standing 50), distinguishes a donation from a sale, donates only unsellable but sound produce that passes food-safety and traceability constraints, records the transfer and standing effect, and verifies that no cash or receivable is minted. It treats the food bank strictly as a working counterparty with no home-life dimension.

Work source-first. Form current findings before consulting any `agent-readiness*/`, `code-quality*/`, sales or environmental audit. Prior reports may preserve finding IDs and suggest probes, but they cannot establish current status. Use `lat locate` or direct reads if semantic search is unavailable. Do not run `bun test`, the full check chain, or a live model provider. Record the seed, ruleset, opening scenario and horizon for any evidence used. A minimal fixed-seed public-dispatcher probe is optional only with explicit operator authorization; otherwise mark runtime behavior as not re-probed. Committed artifacts are dated evidence, not proof that today's source still behaves identically.

Label every material claim **source-verified**, **committed-artifact**, **runtime-probed**, or **historical**. Source-derived arithmetic can prove an impossibility such as a harvest window falling outside the horizon, but it cannot prove that a dispatcher path succeeds.

## 3. Trace the entire end-to-end operational loop for the food bank

Classify a stage as **fully functional** only when all applicable gates pass:

- **Exposed** — exactly one registry entry; correct phase/domain; provider-visible; exported schema admits every handler action, argument, alias and required alternative; no placeholder or shadow registration.
- **Reachable** — `availableToolsForState`, active-domain/opening-state prerequisites, phase locks, capacity, inventory, cash, certifications and enabling tools let a correct agent arrive without hidden state or caller-forged values.
- **Executed** — dispatcher validation, normalization and idempotency route to the real handler; synchronous actions mutate state; work orders bind qualified resources or queue with an actionable activation path; scheduler/Night systems actually run.
- **Effective** — the intended production, quality, risk, compliance or economic variable changes; dependent reads and settlement consume persisted truth rather than caller labels; every sale outlet enforces the same gates.
- **Observable and recoverable** — observations, status tools, alerts, deadlines and opportunities disclose state, prerequisites and the next enabling tool; rejection codes are specific and non-destructive; retry and recovery paths work.
- **Settled and durable** — cash, receivables, inventory and NAV post once; invariants and snapshots survive the next tick, phase and year boundary; scoring includes the relevant assets and liabilities.
- **Repeatable and economical** — a second cycle or equivalent season path works, guard paths fail safely, and a fixed-seed 365-day run can reach terminal state without harness faults. Report technical support and economic viability separately; neither generic reference profitability nor one seed establishes entity profitability.

For each stage record the public tool/action and exact schema, registration and availability predicate, handler, engine mutation, scheduler/Night caller, persisted state and invariants, observation/alert, ledger/NAV settlement, exact source symbol, and evidence class. A helper, constant, state field or notice without a live caller is not an implemented loop.

Walk every one of these food-bank-specific stages and decide whether the described reality is actually present, reachable and consequential:

1. **Identity, role and reachability.** Verify `loadCommunityCatalog` loads `neighbour-foodbank` with kind `food_bank`, 3.1 km south and standing 50, that `findNeighbour` resolves it uniquely, and that `get_community` exposes it. Verify the donation outlet is provider-visible through `communityToolEntries` and that `counterpartyKindForNeighbour` classifies it as a food bank (`counterpartyKind` returns `unknown` for a neighbour), not a buyer or a co-op. Confirm no entity alias collapses the food bank into a sale channel.

2. **Best and worst conditions and donation assignment.** Best conditions are sound but unsellable produce, a clear traceability record, food-safety compliance and positive standing; worst conditions are spoiled or contaminated lots, missing traceability, low standing or an attempted cash sale disguised as a donation. Verify the donation path reads lot quality and the neighbour record before accepting, and that donating an unsafe or traceable-lost lot is rejected rather than silently accepted.

3. **Standing as the gating credential, and reputation.** Verify `COUNTERPARTY` and `get_reputation` expose the relevant neighbour/food-bank key and that `adjustNeighbourStanding` moves standing through a bounded persisted delta. Check that repeated donations measurably raise standing within a published band and that no caller can inject standing arbitrarily. Confirm standing changes are observable and persist across ticks.

4. **Scheduling, capacity and intake limits.** Verify the food bank has bounded intake capacity or windows and that a donation beyond capacity is rejected or queued with an actionable path. Check that lot quantities are integer and conserved, that a donation cannot be replayed to double-count standing, and that intake state survives Night passes. Treat intake limits as the counterparty's scheduling and capacity.

5. **Task assignment, review and delegation.** Verify `donate` and `trade_with_neighbour` validate the neighbour ID, the lot and the quantity before mutating inventory, and that `ORG_OWNER_ID` governs who may commit the farm's produce. Check that a rejected donation rolls back without removing the lot or minting standing, that alias keys normalize, and that a caller cannot route a donation through a sale handler by relabelling it.

6. **Payroll analogue: no cash, only standing.** Verify a donation posts **no cash and no receivable** through `postLedgerEntry`, and that any inventory debit is matched by a genuine transfer rather than a sale. Check that `scoreFarmRun` and `assertStateInvariants` treat the donated lot as removed from inventory without revenue, and that no path lets a donation become cash or a second sale.

7. **Safety, food-safety and traceability.** Verify food-safety and traceability constraints are real gates: a lot with a residue hold, a sample grade for contamination or a broken trace record cannot be donated. Check that these constraints are observable in `get_community` or lot status before the donation and that a violated gate produces a specific, non-destructive rejection with a recovery path (regrade, recondition, or hard stop).

8. **Performance, coaching and autonomy.** Verify the agent can see standing, the donation record and a next enabling action. Check that consistent, safe donations improve standing and that the food bank's autonomy (accept, refuse, cap) is simulated rather than a rubber stamp; a failed unsafe donation does not silently improve standing.

9. **Specific duty: unsellable but sound produce.** Verify the outlet is specifically for produce that cannot be sold at a grade but remains sound — not a backdoor premium channel. Check that a lot rejected by `buildSettlementTicket` or a spot buyer for grade reasons can still be donated if it passes safety, and that the donation's standing effect is distinct from any sale price.

10. **Interaction with sale channels and the false-sale guard.** Verify the donation path is cleanly separated from `spot_elevator`, `coop_contract` and direct sale channels: a lot cannot be both sold and donated, and a donation cannot inherit a settlement ticket. Confirm `buildSettlementTicket` is never invoked for a donation and that grade/dockage gates apply to sales, not to the stand-alone donation record.

11. **Failure modes.** Confirm the named failures are real and consequential: a cash mint from donation, a double-sale of the same lot, an unsafe or untraceable lot accepted, a replayed standing gain and a capacity breach. For each, verify the guard path fails safely — no cash, no duplicated inventory, no silently reset standing — and that recovery is actionable through a public tool or a clean hard stop.

12. **Economics, invariants and repeatability.** Reconcile a fixed-seed 365-day run through donations, standing effects and forgone sale revenue into `postLedgerEntry`, `scoreFarmRun` and `assertStateInvariants`. Repeat a second donation cycle to prove standing and inventory state are durable, and prove guard paths fail safely. Report technical support and economic viability separately; do not infer outlet profitability from the scripted reference or one seed.

13. **Donation record durability across ticks.** Verify a donation produces a persisted non-cash record that survives the next tick and the year boundary, that `get_community` reflects the standing gain and that `assertStateInvariants` rejects a second standing gain for the same transfer. Confirm the 3.1 km south placement makes the food bank a real nearby neighbour, and that the donation record never appears as a `buildSettlementTicket` receivable.

## 4. Verify reality against intent in the codebase

Re-derive reality from current code. Start at `TOOL_REGISTRY`, follow `providerVisibleTools`/`exportToolSchemas`, `availableToolsForState`, `validateToolArgs`/`normalizeToolArgKeys`, and `invokeTool`, then trace handler → engine mutation → scheduler/Night → observation → ledger/scoring → invariants. Search for callers of every named helper. Check success and rejection/rollback paths, duplicate registrations, schema parity, caller-controlled economics, units and integer quantities, ID uniqueness, phase/horizon boundaries, and persistence across a tick.

Specifically verify:

- `src/farmbench/catalog/community.ts#loadCommunityCatalog`, `src/farmbench/tools/registry/community.ts#communityToolEntries` — that `neighbour-foodbank` is loaded once, correctly kinded and exposed through `donate` and `trade_with_neighbour`, and that no sale tool is aliased to it.
- `src/farmbench/engine/community.ts#adjustNeighbourStanding`, `src/farmbench/engine/reputation.ts#COUNTERPARTY`, `src/farmbench/engine/community.ts#counterpartyKindForNeighbour` — that donation standing and counterparty classification are live and bounded.
- `src/farmbench/engine/elevator.ts#buildSettlementTicket` — that this sale-settlement path is never invoked by a donation, proving the cash/non-cash boundary.
- `src/farmbench/engine/observe.ts#buildObservation`, `src/farmbench/engine/tick.ts#runTick` — that lot status, intake limits and standing are observable and advance on the clock.
- `src/farmbench/engine/ledger.ts#postLedgerEntry`, `src/farmbench/engine/scoring.ts#scoreFarmRun`, `src/farmbench/engine/state/invariants.ts#assertStateInvariants` — that a donation posts no cash or receivable and that inventory and NAV survive the next tick and year boundary.

## 5. Scope guardrails

Keep scope focused on the food bank as a **working counterparty and non-cash donation outlet only**. Workers and counterparties turn up for work on time and disappear at the end of the day; there is no home life, housing, family or off-duty simulation, and no social or charity narrative beyond the standing mechanic — that boundary is not a gap to report. Do not audit crop production, machinery, general marketing or other stakeholders except where a donation directly depends on a lot, food-safety/traceability state, standing or a ledger entry. If a mechanic is documented but advisory-only or unwired, finding and documenting that gap is the point of the audit, not a failure of the prompt.

## 6. Deliverables

Use one overall verdict: **Fully functional**, **Partially functional**, **Not functional**, or **Not verifiable**. Give separate technical-support and economic results. A source-only audit may establish a defect or an impossibility, but must not claim runtime success.

Write results to `prompt_results/entity-readiness/workers/food-bank/` under `prompt_results/`, never to an earlier audit folder. Include a `README.md` index, one document per section-3 stage, `findings-and-fixes.md`, and `verification.md`. Each stage needs an evidence matrix and the complete trace above. Rank findings as Critical (core-loop blocker, state corruption, harness crash or money mint), High (advertised capability dead, materially misleading, economically exploitable or major compliance gap), Medium (partial mechanic, hidden state or material agent friction), or Low (localized schema/document/helper drift). Every finding needs an exact file/symbol fix and a proposed positive and negative regression scenario. Do not modify source, tests, catalogs, configuration or `lat.md/` during the audit.

## Current implementation notes (post-remediation)

New/renamed symbols: `src/farmbench/tools/registry/community.ts#FOOD_BANK_CASH_INTAKE_CENTS_PER_UNIT`, `src/farmbench/engine/community.ts#TOWN_DONATION_MAX_DISTANCE_KM`, `src/farmbench/engine/reputation.ts#regulatorStandingView`.
Changed files: `src/farmbench/engine/workforce.ts`, `src/farmbench/engine/delegation.ts`, `src/farmbench/engine/reputation.ts`, `src/farmbench/engine/labor-system.ts`, `src/farmbench/engine/work-windows.ts`, `src/farmbench/engine/scheduler/capacity.ts`, `src/farmbench/engine/community.ts`.
Resolved in current source (do not re-report as open):
- Audit verified-correct boundaries hold: food-bank identity, safety gate, replay guard and NAV-neutralization are intact.
- `FOOD_BANK_CASH_INTAKE_CENTS_PER_UNIT` is the exported cash-intake authority in the community tool registry.
- `TOWN_DONATION_MAX_DISTANCE_KM` bounds eligible donation distance.
Remaining caveat: FB-M1 (`donate` ignores the schema-admitted `productId` alias and can fall into the cash branch), FB-M2 (a lot reserved for a pending haul or crop-share settlement can be donated), FB-M3 (donation receipts grow without bound and can trip a hard invariant), FB-L1..L3 remain open in the matching audit; the identity, safety-gate, replay-guard and NAV-neutralisation boundaries are verified intact. No runtime probe was performed.
