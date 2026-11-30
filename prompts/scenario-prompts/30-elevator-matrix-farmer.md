# Prompt: The elevator-matrix farmer

You are auditing FarmBench for agentic readiness under **one narrow strategy: a harvest-delivery optimizer** whose edge is the elevator matrix — ranking haul destinations, booking slots, and managing grade and moisture dockage to maximise delivered price. The purpose is to find out whether this narrower grain-logistics tech tree works end-to-end through the public tool surface over a full 365-day season — not whether the whole farming life works.

## 1. Read the design docs first, and only these

Read all non-test Markdown files directly under `lat.md/` (exclude `lat.md/tests/**` and `lat.md/.cache/**`), plus root `README.md` and `CHANGELOG.md`. Treat `lat.md/agent-readiness.md`, `lat.md/remediation-state.md`, `lat.md/code-quality-improvements.md`, `lat.md/tool-catalog.md`, `lat.md/tool-plumbing.md`, `lat.md/tools.md`, and `lat.md/navigation.md` as the current implementation map; do not read `plans/` or `deferred/`.

Focus especially on:

- `lat.md/marketing-channels.md` — Elevator and freight, Direct channels, Forward contracts and collections.
- `lat.md/crop-operations.md` — Hauling and storage, Quality grading, Valuation and moisture; `lat.md/crops.md` — Yield and harvest, Crop quality and rotation memory.
- `lat.md/events-markets.md` — Markets and prices, Contracts and futures, Supply shocks and competitors.
- `lat.md/community-welfare.md` — Counterparty reputation; `lat.md/finance.md` — Ledger, Night settlement, Lender covenants and collateral.
- `lat.md/tool-catalog.md` — Markets and logistics, Money and risk; `lat.md/tool-plumbing.md` — Machinery and operations tools; `lat.md/tool-domains.md` — Registry groups, Schema fallbacks, Result codes.
- `lat.md/agent-readiness.md`, `lat.md/remediation-state.md`, `lat.md/code-quality-improvements.md` — current remediation map and prior-audit leads only; re-derive every status from source.

From these documents first, understand how the world, the four-phase/365-day phase clock, work orders, and the public tool surface are supposed to work, and what an elevator-matrix operation is supposed to be able to do.

## 2. Adopt the persona

Adopt the perspective of an AI agent actually playing a full 365-day season through tool calls with the goal of running this delivery-optimised farm and turning a profit. The agent hauls graded lots to the best-ranked elevator, books delivery slots, manages queue wait and freight cost, and accepts or avoids moisture disposition and defect findings. It does not forward-contract, hedge, process, or direct-market — the elevator matrix is the whole edge, and unlike contract marketers it sells spot into the best cash bid net of haul. Do not invoke a live model provider without explicit operator authorization.

Work source-first. Form current findings before consulting any `agent-readiness*/`, `code-quality*/`, or sales/environmental audit. Prior reports may preserve finding IDs and suggest probes, but they cannot establish current status. Use `lat locate` or direct reads if semantic search is unavailable. Do not run `bun test`, the full check chain, or a live model provider. Record the seed, ruleset, opening scenario, and horizon for any evidence used. A minimal fixed-seed public-dispatcher probe is optional only with explicit operator authorization; otherwise mark runtime behavior as not re-probed. Committed artifacts are dated evidence, not proof that today's source still behaves identically.

Label every material claim **source-verified**, **committed-artifact**, **runtime-probed**, or **historical**. Source-derived arithmetic can prove an impossibility such as a bearing period exceeding the horizon, but it cannot prove that a dispatcher path succeeds. Record the exact `seed`, `rulesetId`, opening scenario id, and 365-day horizon in every artifact. Do not assume seed 1 profitability or generic reference profitability proves this persona.

## 3. Trace the entire end-to-end operational loop

Classify a stage as **fully functional** only when all applicable gates pass:

- **Exposed** — exactly one registry entry; correct phase/domain; provider-visible; exported schema admits every handler action, argument, alias, and required alternative; no placeholder or shadow registration.
- **Reachable** — `availableToolsForState`, active-domain/opening-state prerequisites, phase locks, capacity, inventory, cash, certifications, and enabling tools let a correct agent arrive without hidden state or caller-forged values.
- **Executed** — dispatcher validation, normalization, and idempotency route to the real handler; synchronous actions mutate state; work orders bind qualified resources or queue with an actionable activation path; scheduler/Night systems actually run.
- **Effective** — the intended production, quality, risk, compliance, or economic variable changes; dependent reads and settlement consume persisted truth rather than caller labels; every sale outlet enforces the same gates.
- **Observable and recoverable** — observations, status tools, alerts, deadlines, and opportunities disclose state, prerequisites, and the next enabling tool; rejection codes are specific and non-destructive; retry and recovery paths work.
- **Settled and durable** — cash, receivables, inventory, and NAV post once; invariants and snapshots survive the next tick, phase, and year boundary; scoring includes the relevant assets and liabilities.
- **Repeatable and economical** — a second cycle or equivalent season path works, guard paths fail safely, and a fixed-seed 365-day run can reach terminal state without harness faults. Report technical support and economic viability separately; neither generic reference profitability nor one seed establishes persona profitability.

For each stage record the public tool/action and exact schema, registration and availability predicate, handler, engine mutation, scheduler/Night caller, persisted state and invariants, observation/alert, ledger/NAV settlement, exact source symbol, and evidence class. A helper, constant, state field, or notice without a live caller is not an implemented loop.

1. **Orientation** — `get_elevator_matrix` (`*`), `get_storage_status` (`*`), `get_field_status` (`*`), `get_inventory` (`*`), and `get_profit_levers` (`*`): verify lot moisture/grade, buyer alternatives, net revenue, queue state, freight, and next enabling tools are visible before hauling.
2. **Destination ranking** — use `get_elevator_matrix` (`*`) for a real lot or crop/quantity; trace catalog buyer eligibility, engine basis/premium, moisture disposition, drying/shrink, freight, shared receiving capacity, competitor bookings, and rank arithmetic. Do not invent a public `rank_haul_destinations` tool or accept caller basis/premium as settlement truth.
3. **Slot booking** — `schedule_delivery` (`M/A/E`) for receiving capacity, then `haul_load` (`M/A/E`) with the booked bushels, field, lot, and destination; alternatively `sell_spot` (`E`, `scheduleHaul:true`) for the helper-driven booking path. Verify booking consumption, work-order activation, freight cash posting, queue deferral, `SLOT_FULL` alternatives, and no orphaned or double-booked delivery.
4. **Settlement** — `settle_elevator` (`M/A/E`) for hauled lots and `sell_spot` (`E`) for the spot path; trace grade discounts, shrink, drying credits, cracked/mixing/inspection dockage, mycotoxin, malting/IP value, and one inventory/cash posting. The no-lot `settle_elevator` calculator is not a sale. Compare both paths with `settle_specialty_contract`, `sell_direct`, and `sell_product` crop redirection for gate parity.
5. **Reputation** — `get_market_standing` (`*`) and `get_reputation` (`*`): trace sale/default/delivery-miss effects into buyer standing, price, and terms; verify a missed window changes later settlement rather than only emitting a notice.
6. **Missed windows** — trace scheduled deliveries and `applyDeliveryWindowMisses` at Night, penalty funds, receivable/cash effects, recovery, and year-boundary behavior. Verify `DELIVERY_REQUIRED`, `DELIVERY_DEFERRED`, `SLOT_REQUIRED`, and `NOT_AT_ELEVATOR` are specific, non-destructive, and actionable.
7. **Profit** — determine whether the recorded 365-day year rewards net-of-haul destination choice and punishes delay, wet grain, defects, and missed windows through real postings. Separate technical support from persona economics, repeat a second load, and verify terminal ledger, inventory, NAV, and invariants rather than inferring profit from a reference farm.

## 4. Verify reality against intent in the codebase

Re-derive reality from current code. Start at `TOOL_REGISTRY`, follow `providerVisibleTools`/`exportToolSchemas`, `availableToolsForState`, `validateToolArgs`/`normalizeToolArgKeys`, and `invokeTool`, then trace handler → engine mutation → scheduler/Night → observation → ledger/scoring → invariants. Search for callers of every named helper. Check success and rejection/rollback paths, duplicate registrations, schema parity, caller-controlled economics, units and integer quantities, ID uniqueness, phase/horizon boundaries, and persistence across a tick. Use the current owner of a split or moved symbol rather than assuming an older aggregate file still contains it.

Across the loop, explicitly test caller-trusted economics, unit/quantity integrity, duplicate IDs/registrations, parity of every applicable sale outlet's gates, and rejection/retry/recovery paths. Specifically verify:

- Registry and schema ownership: `src/farmbench/tools/registry/logistics.ts#logisticsToolEntries`, `src/farmbench/tools/registry/markets-tool-sell-spot.ts#sellSpotToolEntries`, `src/farmbench/tools/registry/markets.ts#marketsToolEntries`, and `src/farmbench/tools/registry/market-sale-redirect.ts#cropSaleRedirectFor`; compare every action/alias with `src/farmbench/tools/input-schema-fallbacks.ts#fallbackArgKeysFor`.
- Ranking and booking: `src/farmbench/tools/registry/logistics.ts#rankHaulDestinations`, `src/farmbench/tools/registry/logistics.ts#scheduleHaulBooking`, `src/farmbench/tools/registry/logistics.ts#bookedDeliveryBu`, `src/farmbench/engine/elevator.ts#elevatorBuyerAlternatives`, and `src/farmbench/engine/elevator.ts#destinationRealizedPriceCents`; search live callers and distinguish the advisory helper from registered tools.
- Queue and ticket truth: `src/farmbench/engine/elevator.ts#ScaleTicket`, `src/farmbench/engine/elevator.ts#elevatorQueueThroughput`, `src/farmbench/engine/elevator.ts#elevatorQueueWaitHours`, `src/farmbench/engine/elevator.ts#buildSettlementTicket`, `src/farmbench/engine/elevator.ts#elevatorSettlementWithReputation`, `src/farmbench/engine/elevator.ts#elevatorMoistureDisposition`, and `src/farmbench/engine/elevator.ts#inspectionDefectReveal`; reconcile preview lines to posted cash, paid bushels, and remaining lot quantity.
- Grade and caller-price integrity: `src/farmbench/engine/market-sale-paths.ts#settledLotPriceCents`, `src/farmbench/engine/market-sale-paths.ts#gradeDiscountFromPriceCents`, `src/farmbench/engine/markets.ts#sellSpotLot`, and `src/farmbench/engine/lender.ts#lienSaleGuard`; verify caller price/basis/premium/discount marks cannot bypass engine value or collateral gates in any crop outlet.
- Delivery misses and reputation: `src/farmbench/engine/market-system.ts#createMarketSystem`, `src/farmbench/engine/market-system.ts#applyDeliveryWindowMisses`, `src/farmbench/engine/market-system.ts#deliveryMissPenaltyCents`, `src/farmbench/engine/reputation.ts#recordSaleReputation`, and `src/farmbench/engine/reputation.ts#getReputationScore`; trace Night order, penalty clearing, standing, and subsequent price/terms.
- Lot state, observation, and durability: `src/farmbench/engine/crop-completion.ts#applyCropWorkOrderCompletion`, `src/farmbench/engine/storage-logistics.ts#advanceWetHoldingClocks`, `src/farmbench/engine/observe.ts#buildObservation`, `src/farmbench/engine/state/invariants.ts#assertStateInvariants`, `src/farmbench/engine/scoring.ts#computeNav`, and `src/farmbench/engine/scoring.ts#scoreFarmRun`; verify partial lots, unique delivery IDs, queue state, and snapshots survive the next tick and year boundary.
- Dispatcher/schema path: `src/farmbench/tools/registry.ts#TOOL_REGISTRY`, `src/farmbench/tools/registry.ts#providerVisibleTools`, `src/farmbench/tools/registry.ts#exportToolSchemas`, `src/farmbench/tools/registry.ts#availableToolsForState`, `src/farmbench/runner/tool-validation.ts#validateToolArgs`, `src/farmbench/tools/registry-types.ts#normalizeToolArgKeys`, and `src/farmbench/runner/dispatcher.ts#invokeTool`.

## 5. Scope guardrails

Keep scope focused on agentic farming operations and system functionality — the farmer's home life and post-death succession planning are out of scope. Do not audit forward contracts, hedging, processing, or direct channels except where a delivery decision directly changes them. The lens is whether elevator choice is live and profitable.

## 6. Deliverables

Use one overall verdict: **Fully functional**, **Partially functional**, **Not functional**, or **Not verifiable**. Give separate technical-support and economic results. A source-only audit may establish a defect or an impossibility, but must not claim runtime success.

Write results to `prompt_results/agent-readiness-v6/elevator-matrix-farmer/`, never to an earlier audit folder. Include a `README.md` index, one document per section-3 stage, `findings-and-fixes.md`, and `verification.md`. Each stage needs an evidence matrix and the complete trace above. Rank findings as Critical (core-loop blocker, state corruption, harness crash, or money mint), High (advertised capability dead, materially misleading, economically exploitable, or major compliance gap), Medium (partial mechanic, hidden state, or material agent friction), or Low (localized schema/document/helper drift). Every finding needs an exact file/symbol fix and a proposed positive and negative regression scenario. Do not modify source, tests, catalogs, configuration, or `lat.md/` during the audit.

## Current implementation notes (post-remediation)

New/relevant symbols: `src/farmbench/engine/market-system.ts#depositFuturesMargin`, `src/farmbench/engine/reputation.ts#REPUTATION_TRUSTED_MIN_SCORE`, `src/farmbench/engine/lender.ts#hasWarehouseReceipt`.
Changed files: `src/farmbench/engine/market-system.ts`, `src/farmbench/engine/reputation.ts`, `src/farmbench/engine/storage-logistics.ts`, `src/farmbench/tools/registry/markets.ts`.
Resolved since audit: V30-01 - reputation-priced settlement is live; market outlets settle through the state-derived reputation accessor.
Still open (Low): V30-02 - no public ranking/summary tool exposes the elevator matrix.
