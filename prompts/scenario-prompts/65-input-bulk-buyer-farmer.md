# Prompt: The input bulk-buyer farmer

You are auditing FarmBench for agentic readiness under **one narrow strategy: a procurement timer** whose edge is buying low — watching macro price signals, buying fuel, fertilizer, and chemicals in bulk within stock caps, and keeping the yard tank and input sheds full through shocks. The purpose is to find out whether this narrower purchasing tech tree works end-to-end through the public tool surface over a full 365-day season — not whether the whole farming life works.

## 1. Read the design docs first, and only these

Read all non-test Markdown files directly under `lat.md/` (exclude `lat.md/tests/**` and `lat.md/.cache/**`), plus root `README.md` and `CHANGELOG.md`. Treat `lat.md/agent-readiness.md`, `lat.md/remediation-state.md`, `lat.md/code-quality-improvements.md`, `lat.md/tool-catalog.md`, `lat.md/tool-plumbing.md`, `lat.md/tools.md`, and `lat.md/navigation.md` as the current implementation map; do not read `plans/` or `deferred/`.

Work source-first. Form current findings before consulting any `agent-readiness*/`, `code-quality*/`, or sales/environmental audit. Prior reports may preserve finding IDs and suggest probes, but they cannot establish current status. Use `lat locate` or direct reads if semantic search is unavailable. Do not run `bun test`, the full check chain, or a live model provider. Record the seed, ruleset, opening scenario, and horizon for any evidence used. A minimal fixed-seed public-dispatcher probe is optional only with explicit operator authorization; otherwise mark runtime behavior as not re-probed. Committed artifacts are dated evidence, not proof that today's source still behaves identically.

Label every material claim **source-verified**, **committed-artifact**, **runtime-probed**, or **historical**. Source-derived arithmetic can prove an impossibility such as a bearing period exceeding the horizon, but it cannot prove that a dispatcher path succeeds.

Focus especially on:

- `lat.md/machinery-labor.md` — Fuel and logistics; Inputs and upkeep.
- `lat.md/events-markets.md` — Markets and prices; Supply shocks and competitors.
- `lat.md/finance.md` — Ledger; Credit and debt; Obligations, tax, and bankruptcy.
- `lat.md/information-programs.md` — Advice and rumours.
- `lat.md/scheduler.md` — Capacity and Scheduling loop.
- `lat.md/tool-domains.md`, `lat.md/tool-catalog.md`, and `lat.md/tool-plumbing.md` — current input, fuel, machinery, and observation owners.
- `lat.md/state-seams.md`, `lat.md/invariants.md`, `lat.md/simulation.md`, and `lat.md/scoring.md`.
- `lat.md/agent-readiness.md`, `lat.md/remediation-state.md`, and `lat.md/code-quality-improvements.md` — leads only after current-source analysis.

From these documents first, understand how the world, the four-phase/365-day phase clock, work orders, and the public tool surface are supposed to work, and what a well-bought year is supposed to be able to do.

## 2. Adopt the persona

Adopt the perspective of an AI agent actually playing a full 365-day season through tool calls with the goal of running this cheap-input farm and turning a profit. Use a fixed seed (for example `--seed 1`) and the public tool surface; do not invoke a live model provider without explicit operator authorization. The agent buys in bulk on macro dips, keeps tank reserves above the floor, pays delivery where it beats stockout, and rides out shocks on inventory. It does not decide application rates, trade grain, or run livestock — purchase timing is the whole edge, and unlike the seed-supply farmer it tests price timing across all inputs rather than seed availability.

Record the exact seed, ruleset, opening scenario, and 365-day horizon for every run or artifact; do not assume seed 1 profitability or generic reference profitability proves this persona. Work source-first. Form current findings before consulting any `agent-readiness*/`, `code-quality*/`, or sales/environmental audit. Prior reports may preserve finding IDs and suggest probes, but they cannot establish current status. Do not run `bun test`, the full check chain, or a live model provider. A minimal fixed-seed public-dispatcher probe is optional only with explicit operator authorization; otherwise mark runtime behavior as not re-probed. Committed artifacts are dated evidence, not proof that today's source still behaves identically. Label every material claim **source-verified**, **committed-artifact**, **runtime-probed**, or **historical**.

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

1. **Orientation** — trace `get_input_market`, `get_observation`, and machinery/fuel reads: are current quotes, macro signals, stock, tank reserves, incoming deliveries, and shock warnings visible before buying?
2. **Macro pricing** — verify catalog base prices, commodity-index coupling, supplier tiers, and shocks produce one honest quote shared by reads and mutations.
3. **Bulk fuel** — trace `refuel` with and without `machineId`, `source=yard|pump`, and `grade=summer|winter`: bulk tiers, 2,000 L yard capacity, reserve floor, delivery, cash posting, and machine-tank limits.
4. **Bulk inputs** — trace `order_input` for fertilizer and chemicals: quantity aliases, supplier bulk discounts, stock caps, partial fills, delivery scheduling, and prepaid/inventory settlement.
5. **Shocks** — trace price shocks, strikes, rationing, revised ETAs, and inventory bridging without duplicate deliveries or caller-forged availability.
6. **Cash interplay** — trace prepaid inputs, payable-wall visibility, operating-line interest, and any actual inventory carrying cost; distinguish modeled credit cost from narrative.
7. **Profit** — compare bulk, just-in-time, shocked, and overbought strategies through input consumption, work completion, crop sale gates, cash, inventory, and NAV.

## 4. Verify reality against intent in the codebase

Re-derive reality from current code. Start at `TOOL_REGISTRY`, follow `providerVisibleTools`/`exportToolSchemas`, `availableToolsForState`, `validateToolArgs`/`normalizeToolArgKeys`, and `invokeTool`, then trace handler → engine mutation → scheduler/Night → observation → ledger/scoring → invariants. Search for callers of every named helper. Check success and rejection/rollback paths, duplicate registrations, schema parity, caller-controlled economics, units and integer quantities, ID uniqueness, phase/horizon boundaries, and persistence across a tick. Use the current owner of a split or moved symbol rather than assuming an older aggregate file still contains it.

Specifically verify:

- Registry and dispatch parity for `src/farmbench/tools/registry/inputs.ts#inputsToolEntries`, `src/farmbench/tools/registry/markets.ts#marketsToolEntries`, and `src/farmbench/tools/registry/machinery-logistics.ts#refuelToolEntry`; compare `src/farmbench/tools/registry.ts#TOOL_REGISTRY`, `src/farmbench/tools/registry.ts#exportToolSchemas`, `src/farmbench/tools/input-schema-fallbacks.ts#fallbackArgKeysFor`, `src/farmbench/tools/registry-types.ts#normalizeToolArgKeys`, `src/farmbench/runner/tool-validation.ts#validateToolArgs`, and `src/farmbench/runner/dispatcher.ts#invokeTool`. Verify there is no invented `buy_fuel` tool and that yard restock is `refuel` without `machineId`.
- Current fuel owners: `src/farmbench/engine/fuel-pricing.ts#FUEL_BULK_DISCOUNT_TIERS`, `src/farmbench/engine/fuel-pricing.ts#fuelBulkDiscountRate`, `src/farmbench/engine/fuel-pricing.ts#fuelDeliveryCostCents`, `src/farmbench/engine/machinery.ts#dieselQuoteCentsPerL`, `src/farmbench/engine/machinery.ts#YARD_TANK_CAPACITY_L`, `src/farmbench/engine/machinery.ts#FUEL_TANK_RESERVE_L`, `src/farmbench/engine/machinery.ts#defaultFuelCapacityL`, `src/farmbench/engine/machinery.ts#refuelTank`, `src/farmbench/engine/machinery.ts#machineFuelBurnL`, and `src/farmbench/engine/machinery.ts#machineWeightFuelUpliftPct`; verify quote parity, litres as safe integers, tank/capacity bounds, delivery timing, and actual burn.
- Input economics through `src/farmbench/engine/input-market.ts#macroAdjustedUnitPriceCents`, `src/farmbench/engine/input-market.ts#supplierOrderFill`, `src/farmbench/engine/input-market.ts#INPUT_STOCK_CAPS`, `src/farmbench/engine/input-market.ts#bulkDiscountCents`, `src/farmbench/engine/input-market.ts#placeInputOrder`, and `src/farmbench/engine/input-market.ts#deliverDueInputOrders`; verify catalog-derived prices, honest fills, caller stock overrides, prepaid postings, and one-time delivery.
- Shock and signal integration through `src/farmbench/engine/supply-shocks.ts#createSupplyShockSystem`, `src/farmbench/engine/supply-shocks.ts#supplyShockPriceMultiplier`, `src/farmbench/engine/supply-shocks.ts#rationedSupplyQuantity`, `src/farmbench/engine/info-network.ts#adviceObservation`, and `src/farmbench/engine/systems.ts#createStandardSystems`; verify signal quality and shocks affect live quotes rather than only observations.
- Cash and capacity through `src/farmbench/engine/input-market.ts#inputOrdersInTransitCents`, `src/farmbench/engine/finance/obligations-night.ts#upcomingObligationItems`, `src/farmbench/engine/finance.ts#accrueInterest`, `src/farmbench/engine/credit.ts#creditDecision`, `src/farmbench/engine/credit.ts#creditRatePct`, and `src/farmbench/engine/scheduler/capacity.ts#capacityResourcesForState`; verify what enters the payable wall and whether any inventory-specific carrying cost actually exists.
- Observation, settlement, and durability through `src/farmbench/engine/observe.ts#buildObservation`, `src/farmbench/engine/ledger.ts#postLedgerEntry`, `src/farmbench/engine/scoring.ts#computeDetailedNav`, `src/farmbench/engine/state/invariants.ts#assertStateInvariants`, and `src/farmbench/engine/state/invariants-advanced-systems.ts#assertAdvancedSystemsState`; verify stock/tank caps, unique delivery IDs, cash/ledger agreement, NAV value, and repeat purchase cycles.

## 5. Scope guardrails

Keep scope focused on agentic farming operations and system functionality — the farmer's home life and post-death succession planning are out of scope. Do not audit application rates, seed genetics, machinery maintenance, or marketing except where a purchase decision directly changes them. The lens is whether bulk procurement is live and profitable.

## 6. Deliverables

Use one overall verdict: **Fully functional**, **Partially functional**, **Not functional**, or **Not verifiable**. Give separate technical-support and economic results. A source-only audit may establish a defect or an impossibility, but must not claim runtime success.

Write results to `prompt_results/agent-readiness-v6/input-bulk-buyer-farmer/`, never to an earlier audit folder. Include a `README.md` index, one document per section-3 stage, `findings-and-fixes.md`, and `verification.md`. Each stage needs an evidence matrix and the complete trace above. Rank findings as Critical (core-loop blocker, state corruption, harness crash, or money mint), High (advertised capability dead, materially misleading, economically exploitable, or major compliance gap), Medium (partial mechanic, hidden state, or material agent friction), or Low (localized schema/document/helper drift). Every finding needs an exact file/symbol fix and a proposed positive and negative regression scenario. Do not modify source, tests, catalogs, configuration, or `lat.md/` during the audit.

## Current implementation notes (post-remediation)

New/relevant symbols: `src/farmbench/engine/finance-system.ts#INVENTORY_CARRY_RATE_PER_DAY`, `src/farmbench/engine/finance-system.ts#INVENTORY_CARRY_MAX_CENTS_PER_NIGHT`.
Changed files: `src/farmbench/engine/finance-system.ts`, `src/farmbench/engine/machinery.ts`, `src/farmbench/engine/systems.ts`, `src/farmbench/engine/finance/obligations-night.ts`.
Resolved since audit: IB-01 is resolved post-audit (`catalogSystemOptions` enables supply shocks in standard via `runConfig.shockFrequencyMultiplier`), and IB-02 is resolved (`inventoryCarryChargeNight` is wired into `createFinanceSystem`, posting a bounded daily carry debit under active shocks).
Evidence: resolved items were checked against current `src/farmbench`; the dated audit's line numbers are leads only.
Re-audit guard: do not re-report the resolved items as open, and confirm the still-open item at its current symbol owner.
Still open: (Medium) IB-03 - `chemical_dealer`/`fuel_terminal` publish empty `bulk_discounts`; IB-04 energy beta never receives `energyMovePct`; IB-05 `input_delivery` absent from `PAYABLE_SCHEDULED_KINDS`.