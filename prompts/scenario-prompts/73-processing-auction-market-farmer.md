# Prompt: The processing-and-auction-market farmer

You are auditing FarmBench for agentic readiness under **one narrow strategy: a cull-and-meat seller** whose edge is the outlet — routing spent layers, culls, and meat animals between processor slots and auctions, respecting capacity, commissions, and sale gates. The purpose is to find out whether this narrower outlet tech tree works end-to-end through the public tool surface over a full 365-day season — not whether the whole farming life works.

## 1. Read the design docs first, and only these

Read all non-test Markdown files directly under `lat.md/` (exclude `lat.md/tests/**` and `lat.md/.cache/**`), plus root `README.md` and `CHANGELOG.md`. Treat `lat.md/tool-catalog.md`, `lat.md/tool-plumbing.md` and `lat.md/tools.md` as the current implementation map; do not read `plans/` or `deferred/`.

Work source-first. Form current findings before consulting any `agent-readiness*/`, `code-quality*/`, or sales/environmental audit. Prior reports may preserve finding IDs and suggest probes, but they cannot establish current status. Use `lat locate` or direct reads if semantic search is unavailable. Do not run `bun test`, the full check chain, or a live model provider. Record the seed, ruleset, opening scenario, and horizon for any evidence used. A minimal fixed-seed public-dispatcher probe is optional only with explicit operator authorization; otherwise mark runtime behavior as not re-probed. Committed artifacts are dated evidence, not proof that today's source still behaves identically.

Label every material claim **source-verified**, **committed-artifact**, **runtime-probed**, or **historical**. Source-derived arithmetic can prove an impossibility such as a bearing period exceeding the horizon, but it cannot prove that a dispatcher path succeeds.

Focus especially on:

- `lat.md/livestock-systems.md` — **Movement, processing, and reportables**, **Disease and health**, **Welfare and husbandry**, and **Routine procedures**.
- `lat.md/livestock.md` — **Herds**, **Detail levels**, and **Dairy and processing**.
- `lat.md/compliance-trade.md` — **Food safety** and **Chain audit and verification**.
- `lat.md/events-markets.md` — **Market report rhythm**, **Markets and prices**, and **Supply shocks and competitors**.
- `lat.md/enterprise-economics.md` — **Chains and sale paths** and **Upkeep, insurance, and lending**.
- `lat.md/finance.md` — **Ledger** and **Night settlement**; `lat.md/finance-night.md` — **Transfers and compliance** and **Lending and covenants**.
- `lat.md/scoring.md` — **NAV and outcomes** and **Single-authority valuation adjustments**.
- `lat.md/tool-catalog.md` — **Field and animals**, **Money and risk**, and **Markets and logistics**; `lat.md/tool-plumbing.md` — **Livestock tools** and **Livestock sales and processing**.
- `lat.md/validity-evidence.md#Coverage and methodology` — **Agent-readiness v4 remediation sweep**; `lat.md/lat.md` and `lat.md/provenance-integrity.md` only as current-map leads to re-check in source.

From these documents first, understand how the world, the four-phase/365-day phase clock, Night herd and market passes, and the public tool surface are supposed to work, and what a well-routed seller is supposed to be able to do.

## 2. Adopt the persona

Adopt the perspective of an AI agent actually playing a full 365-day season through tool calls with the goal of running this best-price herd exit and turning a profit. Use a documented fixed seed and the public tool surface. The agent compares processor slots against auctions net of fees, respects daily capacity, honours withdrawal and quarantine gates, and never accepts cull-cow money for a layer. It does not breed, feed, or process into finished goods — outlet choice is the whole edge, and unlike value-added processors it tests the raw-animal and carcass-lot sale paths rather than the curing or cheese line.

Record the seed, ruleset, opening scenario, and horizon for every artifact or authorized probe. Do not assume seed 1 profitability or generic reference profitability proves this persona. Work source-first and form current findings before consulting prior audits; prior reports are leads only. Do not run `bun test`, the full check chain, or a live model provider. Label every material claim **source-verified**, **committed-artifact**, **runtime-probed**, or **historical**; a source-only audit may establish a defect or impossibility, not runtime success.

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

1. **Orientation** — use `get_observation`, `get_herd_status`, `get_processor_queue`, `get_livestock_movements`, and `manage_markets action=weight`; verify the agent can discover sale-ready head, withdrawal/quarantine/standstill clocks, remaining processor capacity, transport welfare, and weight-class timing before committing stock.
2. **Processor path** — trace `send_to_processing` (`species`, integer `headCount`/`head`, optional `pickupDay`) and the older `manage_livestock action=processor_delivery`; verify requested-day capacity, finite daily usage, welfare/weight acceptance, species-specific pricing, receivable booking, and pickup settlement. Do not assume the two handlers share capacity or economics.
3. **Auction path** — trace `manage_livestock action=auction`; verify integer head scope, seeded bids and reserve, commission/yardage/shrink, transport welfare, caller-price rejection or clamping, immediate cash posting, and comparison against processor net proceeds.
4. **Sale gates** — exercise `cull_livestock`, `process_livestock`, `send_to_processing`, `manage_livestock action=auction|processor_delivery|sell`, and `sell_product`; verify arrival standstill, quarantine, cohort/individual withdrawal, deadstock, and movement-certificate parity across every outlet, including rejection rollback and enabling-tool guidance.
5. **Weight advice** — trace `manage_markets action=weight` for its supported cattle/hog species aliases and `weightKg`; verify advice changes a real timing decision or is clearly advisory, and that it cannot invent a sale price or bypass a gate.
6. **Settlement** — follow auction/cull cash, processor receivables, and `process_livestock` inventory lots through `sell_product`; verify fees post once, scheduled pickups clear once, cash matches the ledger, inventory/head/value change consistently, and NAV includes surviving herds, inventory, and receivables without double counting.
7. **Profit and repeatability** — determine whether a fixed-seed 365-day outlet-discipline strategy can complete a second sale cycle and reach terminal state; distinguish technical support from economic viability and show how wrong-routing, blocked sales, or missed pickups change net cash.

## 4. Verify reality against intent in the codebase

Re-derive reality from current code. Start at `TOOL_REGISTRY`, follow `providerVisibleTools`/`exportToolSchemas`, `availableToolsForState`, `validateToolArgs`/`normalizeToolArgKeys`, and `invokeTool`, then trace handler → engine mutation → scheduler/Night → observation → ledger/scoring → invariants. Search for callers of every named helper. Check success and rejection/rollback paths, duplicate registrations, schema parity, caller-controlled economics, units and integer quantities, ID uniqueness, phase/horizon boundaries, and persistence across a tick. Use the current owner of a split or moved symbol rather than assuming an older aggregate file still contains it.

Specifically verify the outlet loop:

- `src/farmbench/engine/livestock-processing.ts#auctionFeeSchedule`, `src/farmbench/engine/livestock-processing.ts#processorDeliverySlots`, `src/farmbench/engine/livestock-processing.ts#DEFAULT_PROCESSOR_DAILY_CAPACITY_HEAD`, `src/farmbench/engine/livestock-processing.ts#AUCTION_BID_SPREAD_FRACTION`, `src/farmbench/engine/livestock-processing.ts#auctionSale`, `src/farmbench/engine/livestock-processing.ts#cullSettlementCents`, and `src/farmbench/engine/livestock-processing.ts#processorTransportSettlement` against every live caller.
- `src/farmbench/engine/livestock-sale-gate.ts#livestockSaleGate`, `src/farmbench/engine/livestock-sale-gate.ts#LIVESTOCK_SALE_GATE_CODES`, `src/farmbench/engine/livestock-cohorts.ts#saleGateForHerd`, `src/farmbench/engine/livestock-health.ts#checkLivestockSaleAllowed`, `src/farmbench/engine/livestock-health.ts#withdrawalTicksRemaining`, `src/farmbench/engine/livestock-husbandry.ts#arrivalStandstill`, `src/farmbench/engine/livestock-movements.ts#certificateForHerd`, and `src/farmbench/engine/livestock-reportable.ts#orderStandstill`; prove all-outlet parity rather than trusting the shared helper's existence.
- `src/farmbench/tools/registry/markets.ts#marketsToolEntries`, `src/farmbench/tools/livestock/registry-livestock-depth.ts#manageLivestockDepth`, `src/farmbench/tools/livestock/registry-livestock-sales.ts#sellLivestockProduct`, and `src/farmbench/tools/registry/animal-care.ts#animalCareToolEntries`; compare schema-declared arguments, aliases, phases, prerequisites, handler reads, and result codes.
- `src/farmbench/engine/market-system.ts#createMarketSystem` and `src/farmbench/engine/market-system.ts#settleDueProcessing`; verify the private settlement helper has a live Night caller, handles same-year and cross-year due dates, and removes each scheduled receivable exactly once.
- `src/farmbench/engine/market-rhythm.ts#weightClassAdvice`, `src/farmbench/engine/market-rhythm.ts#advanceMarketRhythmNight`, `src/farmbench/engine/market-sale-paths.ts#qualityAdjustedPriceCents`, and `src/farmbench/tools/registry/market-rhythm.ts#marketRhythmToolEntries`.
- `src/farmbench/engine/observe.ts#buildObservation` and `src/farmbench/engine/observe-views.ts`; verify slot calendars, fee previews, gate clocks, pickup risk, and enabling tools are actually projected.
- `src/farmbench/engine/ledger.ts#postLedgerEntry`, `src/farmbench/engine/scoring.ts#scoreFarmRun`, `src/farmbench/engine/zone-observability.ts#livestockNavValueCents`, and the scheduled-item, livestock, and ledger invariants under `src/farmbench/engine/state/invariants.ts#assertStateInvariants`.

Across the loop, explicitly test caller-trusted economics, head/weight/lot unit integrity, duplicate herd/movement/scheduled IDs, duplicate or shadow registrations, rejected-sale non-destructiveness, recovery after `NO_DELIVERY_SLOT`/`AUCTION_UNSOLD`/gate rejection, and persistence across the next tick and year boundary.

## 5. Scope guardrails

Keep scope focused on agentic farming operations and system functionality — the farmer's home life and post-death succession planning are out of scope. Do not audit breeding, feeding, health programmes, or finished-goods processing except where an outlet decision directly changes them. The lens is whether processor-versus-auction routing is live and profitable.

## 6. Deliverables

Use one overall verdict: **Fully functional**, **Partially functional**, **Not functional**, or **Not verifiable**. Give separate technical-support and economic results. A source-only audit may establish a defect or an impossibility, but must not claim runtime success.

Write results to `prompt_results/agent-readiness-v6/processing-auction-market-farmer/`, never to an earlier audit folder. Include a `README.md` index, one document per section-3 stage, `findings-and-fixes.md`, and `verification.md`. Each stage needs an evidence matrix and the complete trace above. Rank findings as Critical (core-loop blocker, state corruption, harness crash, or money mint), High (advertised capability dead, materially misleading, economically exploitable, or major compliance gap), Medium (partial mechanic, hidden state, or material agent friction), or Low (localized schema/document/helper drift). Every finding needs an exact file/symbol fix and a proposed positive and negative regression scenario. Do not modify source, tests, catalogs, configuration, or `lat.md/` during the audit.

## Current implementation notes (post-remediation)

New/relevant symbols: `src/farmbench/engine/market-system.ts#depositFuturesMargin`, `src/farmbench/engine/market-system.ts#settleDueProcessing`.
Changed files: `src/farmbench/engine/market-system.ts`, `src/farmbench/engine/markets.ts`, `src/farmbench/engine/livestock-sale-gate.ts`, `src/farmbench/tools/registry/markets.ts`.
Resolved since audit: The two prior suspicions are refuted - both processor handlers call `processorCapacityForState`/`processorDeliverySlots`, and `settleDueProcessing` is called at `market-system.ts:551`.
Evidence: resolved items were checked against current `src/farmbench`; the dated audit's line numbers are leads only.
Re-audit guard: do not re-report the resolved items as open, and confirm the still-open item at its current symbol owner.
Still open: PA-01 is not reproducible - `markets.ts` reads `herdId` with `UNKNOWN_HERD`, species-mismatch and head checks. Remaining Medium findings: pickup-day capacity is checked against today's usage and never reserved, so future pickup days can be overbooked and the two processor handlers do not share future-day capacity; an unbounded `pickupDay` can persist a scheduled item that the Night invariant rejects. Low F3 - the deadstock rejection names `manage_livestock action:depopulate` instead of the disposal task.