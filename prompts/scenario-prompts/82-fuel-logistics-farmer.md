# Prompt: The fuel-logistics farmer

You are auditing FarmBench for agentic readiness under **one narrow strategy: a fuel quartermaster** whose edge is never-empty tanks at the lowest price — buying bulk on discount tiers, keeping the yard tank above reserve, paying delivery where it beats stockout, and accounting for weight uplift on burn. The purpose is to find out whether this narrower fuel tech tree works end-to-end through the public tool surface over a full 365-day season — not whether the whole farming life works.

## 1. Read the design docs first, and only these

Read all non-test Markdown files directly under `lat.md/` (exclude `lat.md/tests/**` and `lat.md/.cache/**`), plus root `README.md` and `CHANGELOG.md`. Treat `lat.md/agent-readiness.md`, `lat.md/remediation-state.md`, `lat.md/code-quality-improvements.md`, `lat.md/tool-catalog.md`, `lat.md/tool-plumbing.md`, `lat.md/tools.md`, and `lat.md/navigation.md` as the current implementation map; do not read `plans/` or `deferred/`.

Work source-first. Form current findings before consulting any `agent-readiness*/`, `code-quality*/`, or sales/environmental audit. Prior reports may preserve finding IDs and suggest probes, but they cannot establish current status. Use `lat locate` or direct reads if semantic search is unavailable. Do not run `bun test`, the full check chain, or a live model provider. Record the seed, ruleset, opening scenario, and horizon for any evidence used. A minimal fixed-seed public-dispatcher probe is optional only with explicit operator authorization; otherwise mark runtime behavior as not re-probed. Committed artifacts are dated evidence, not proof that today's source still behaves identically.

Label every material claim **source-verified**, **committed-artifact**, **runtime-probed**, or **historical**. Source-derived arithmetic can prove an impossibility such as a bearing period exceeding the horizon, but it cannot prove that a dispatcher path succeeds.

Focus especially on:

- `lat.md/machinery-labor.md` — **Fuel and logistics**, **Machinery wear**, **Labor**, and **Inputs and upkeep**.
- `lat.md/scheduler.md` — **Capacity**, **Scheduling loop**, **Carry-over and resume**, and **Crew capacity caveat**.
- `lat.md/events-markets.md` — **Supply shocks and competitors** and **Events**.
- `lat.md/environmental-systems.md` — **Environmental readiness integration**.
- `lat.md/land-water.md` — **Farm utilities**.
- `lat.md/finance.md` — **Ledger**, **Night settlement**, and **Obligations, tax, and bankruptcy**; `lat.md/finance-night.md` — **Tax and obligations**.
- `lat.md/enterprise-economics.md` — **Upkeep, insurance, and lending**.
- `lat.md/scoring.md` — **NAV and outcomes** and **Single-authority valuation adjustments**.
- `lat.md/tool-catalog.md` — **Machinery and labor**, **Markets and logistics**, and **Observation and memory**; `lat.md/tool-plumbing.md` — **Machinery and operations tools**.
- `lat.md/remediation-state.md` — **Agent-readiness v4 remediation sweep**; `lat.md/agent-readiness.md` and `lat.md/code-quality-improvements.md` only as current-map leads to re-check in source.

From these documents first, understand how the world, the four-phase/365-day phase clock, work-order and machinery Night passes, and the public tool surface are supposed to work, and what a fuel-secure operation is supposed to be able to do.

## 2. Adopt the persona

Adopt the perspective of an AI agent actually playing a full 365-day season through tool calls with the goal of running this always-fuelled farm and turning a profit. Use a documented fixed seed and the public tool surface. The agent buys bulk on tier breaks, refuels the yard tank before windows, never breaches reserve, and times delivery against fieldwork. It does not tune machines, schedule work, or trade — fuel logistics are the whole edge, and unlike the maintenance-shop farmer it tests supply and price rather than repair.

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

1. **Orientation** — use `get_machinery_status`, `get_input_market`, `get_supply_shocks`, `get_action_capacity`, and `get_observation`; verify machine tanks, usable fuel above reserve, yard diesel lots, pending deliveries, burn demand, work windows, and shock warnings are visible before a window.
2. **Bulk tiers and purchase** — trace `refuel` with no `machineId` for yard delivery, `refuel` with `machineId` for machine fill, and `order_input` for diesel; verify integer litres, 500 L/1,000 L tiers, delivery fee, catalog/macro/shock quote, caller-price rejection, and which path owns the canonical price.
3. **Yard and machine reserves** — verify the 2,000 L yard capacity includes incoming orders, machine capacity and 5 L unreachable reserve, `TANK_FULL`/`TANK_CAPACITY` rejection, and whether any enforceable yard reserve floor exists rather than assuming one.
4. **Delivery** — trace next-morning `fuel_delivery` scheduling, prepaid expense posting, pending-capacity accounting, morning delivery, inventory lot creation, and duplicate-delivery protection; compare pump premium versus delivery cost and stockout delay.
5. **Burn accounting** — trace work-order hours through machine fuel burn, terrain/calibration uplift, `machineWeightFuelUpliftPct`, reserve draw, dry-order pause, and ledger cost; verify machines without `fuelTankL` cannot silently evade the regime and that weight uplift has a live caller.
6. **Shock cover** — trace fuel price multipliers and rationed supply through quotes, orders, deliveries, and observations; verify inventory bridges a shock and that rejected or partial orders do not consume cash without fuel.
7. **Profit and repeatability** — complete multiple refill/delivery/burn cycles and a dry-tank recovery within 365 days; verify fuel expense, inventory, prepaid expenses, machinery value, and stalled-work costs, and separate technical support from economic viability.

## 4. Verify reality against intent in the codebase

Re-derive reality from current code. Start at `TOOL_REGISTRY`, follow `providerVisibleTools`/`exportToolSchemas`, `availableToolsForState`, `validateToolArgs`/`normalizeToolArgKeys`, and `invokeTool`, then trace handler → engine mutation → scheduler/Night → observation → ledger/scoring → invariants. Search for callers of every named helper. Check success and rejection/rollback paths, duplicate registrations, schema parity, caller-controlled economics, units and integer quantities, ID uniqueness, phase/horizon boundaries, and persistence across a tick. Use the current owner of a split or moved symbol rather than assuming an older aggregate file still contains it.

Keep scope focused on fuel supply, price, and burn. Specifically verify:

- `src/farmbench/engine/fuel-pricing.ts#FUEL_BULK_DISCOUNT_TIERS`, `src/farmbench/engine/fuel-pricing.ts#fuelBulkDiscountRate`, and `src/farmbench/engine/fuel-pricing.ts#fuelDeliveryCostCents`; these symbols no longer live in `machinery.ts`.
- `src/farmbench/engine/machinery.ts#dieselQuoteCentsPerL`, `src/farmbench/engine/machinery.ts#machineFuelBurnL`, `src/farmbench/engine/machinery.ts#machineWeightFuelUpliftPct`, `src/farmbench/engine/machinery.ts#fuelBurnAgainstReserve`, `src/farmbench/engine/machinery.ts#lowFuelReserveObservation`, `src/farmbench/engine/machinery.ts#refuelTank`, `src/farmbench/engine/machinery.ts#YARD_TANK_CAPACITY_L`, and `src/farmbench/engine/machinery.ts#FUEL_TANK_RESERVE_L`.
- `src/farmbench/tools/registry/machinery-logistics.ts#refuelToolEntry`; verify the public `refuel` schema, `machineId`/`litres`/`source`/`grade` arguments, M/A/E phase, yard and pump branches, and exact result data.
- `src/farmbench/tools/registry/machinery.ts#machineryToolEntries`, `src/farmbench/tools/registry/inputs.ts#inputsToolEntries`, and `src/farmbench/engine/input-market.ts#placeInputOrder`; compare diesel ordering with `refuel` for quote, rationing, delivery, and settlement parity.
- `src/farmbench/engine/machinery-system.ts#createMachinerySystem` and `src/farmbench/engine/machinery-system.ts#deliverDueFuel`; verify burn, dry-order pause, morning delivery, lot IDs, and once-only prepaid conversion.
- `src/farmbench/engine/scheduler/index.ts#postWorkOrderCosts`; compare its delivered-price formula with `dieselQuoteCentsPerL` and `fuelDeliveryCostCents` so burn and purchase cannot use different economic truths.
- `src/farmbench/engine/supply-shocks.ts#supplyShockPriceMultiplier` and `src/farmbench/engine/supply-shocks.ts#rationedSupplyQuantity`; verify live fuel callers.
- `src/farmbench/engine/observe.ts#buildObservation`, `src/farmbench/engine/observe-views.ts`, `src/farmbench/engine/ledger.ts#postLedgerEntry`, `src/farmbench/engine/scoring.ts#scoreFarmRun`, and `src/farmbench/engine/state/invariants.ts#assertStateInvariants`.

Across the loop, explicitly check caller-trusted diesel prices, integer-litre and capacity integrity, duplicate delivery/lot/notice IDs, shadow registrations, quote parity, rejection rollback, dry-tank recovery, and persistence across the next tick and year boundary.

## 5. Scope guardrails

Keep scope focused on agentic farming operations and system functionality — the farmer's home life and post-death succession planning are out of scope. Do not audit machine repair, work scheduling, input purchasing beyond fuel, or marketing except where a fuel decision directly changes them. The lens is whether fuel logistics are live and economical.

## 6. Deliverables

Use one overall verdict: **Fully functional**, **Partially functional**, **Not functional**, or **Not verifiable**. Give separate technical-support and economic results. A source-only audit may establish a defect or an impossibility, but must not claim runtime success.

Write results to `prompt_results/agent-readiness-v6/fuel-logistics-farmer/`, never to an earlier audit folder. Include a `README.md` index, one document per section-3 stage, `findings-and-fixes.md`, and `verification.md`. Each stage needs an evidence matrix and the complete trace above. Rank findings as Critical (core-loop blocker, state corruption, harness crash, or money mint), High (advertised capability dead, materially misleading, economically exploitable, or major compliance gap), Medium (partial mechanic, hidden state, or material agent friction), or Low (localized schema/document/helper drift). Every finding needs an exact file/symbol fix and a proposed positive and negative regression scenario. Do not modify source, tests, catalogs, configuration, or `lat.md/` during the audit.

## Current implementation notes (post-remediation)

New/relevant symbols: `src/farmbench/engine/machinery.ts#COLD_WEAR_MULTIPLIER`, `src/farmbench/engine/machinery.ts#COLD_START_UPSET_PCT`.
Changed files: `src/farmbench/engine/machinery.ts`, `src/farmbench/engine/power-system.ts`, `src/farmbench/tools/registry/machinery-logistics.ts`, `src/farmbench/engine/finance-system.ts`.
Resolved since audit: The matching audit confirmed no finding resolved; a shared `deliveredFuelPriceCentsPerL` helper was added but only feeds the non-regime fallback, so this is a partial mitigation, not a closed finding.
Evidence: resolved items were checked against current `src/farmbench`; the dated audit's line numbers are leads only.
Re-audit guard: do not re-report the resolved items as open, and confirm the still-open item at its current symbol owner.
Still open: (High) F1 - work-order fuel burns at `DIESEL_PRICE_CENTS_PER_L * fuelMultiplier` while purchase uses `dieselQuoteCentsPerL`; F2 refuel bypasses rationing and F3 uses a second cash authority.