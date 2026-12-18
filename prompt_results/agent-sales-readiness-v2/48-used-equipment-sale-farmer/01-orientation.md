# Stage 1 — Orientation: what an agent can see before a used-equipment sale

Audit lens: an AI agent running a machinery-trading farm for a 365-day season through tool calls. It buys and repairs a machine, checks condition-scaled resale helpers, lists/sells through the public tool, and reconciles gain or loss against cash and NAV.

## Design intent

- `lat.md/machinery-labor.md#Machinery wear` states that resale value and repair quotes scale from a stable `fullConditionValueCents` basis rather than from the current resale value, so repairing a low-condition machine cannot compound NAV.
- `lat.md/machinery-labor.md#Acquisition and auctions` names `buyMachine`/`sellMachine` as the ownership-change pair, `auctionSettlement` as the auction authority, and explicitly notes that the observation auction mark books from `machineBookValueCents` while settlement passes `fullConditionValueCents` into `auctionRealisedGrossCents` — "a displayed mark can differ from the settled hammer even though settlement has one authority".
- `lat.md/scoring.md#NAV and outcomes` makes `computeNav` the holding mark, with `forcedLiquidationNav` applying `FORCED_LIQUIDATION_HAIRCUTS`; the machinery bucket is a NAV asset.
- `lat.md/tool-catalog.md#Machinery and labor` places machinery tools at orders 43–72.5 (status 43, buy 44, sell 45, maintenance 47, lease 68, hire contractor 72).

## What is actually surfaced

| Surface | Fields | Source |
| --- | --- | --- |
| Observation sale slice | machines: `machineId`, `quoteCents` (engine quote at the current clock), `bookCents`, `enablingTool: sell_machine` | `src/farmbench/engine/observe-views.ts#buildSalesObservationSlices` (machine rows at lines 1889–1899), assembled into `farm.sales` in `observe-views.ts` (~5338) and `observe.ts` (~4353) |
| Observation infrastructure slice | `infrastructure.machines`: `machineId`, `condition`, `grounded`, `available`, `laidUp`, `layUpStructureId`, `readyTick`, `enablingTool` when grounded | `src/farmbench/engine/observe-views.ts#projectInfrastructureView` (2778; machines at ~2802–2822), assembled as `observation.infrastructure` by `observe.ts` (~4622) |
| `get_machinery_status` | `condition`, `resaleValueCents`, `fullConditionValueCents`, `bookValueCents`, `saleQuoteCents`, `estimatedAgeYears`, `conditionAtResaleCents`, delivered/available day, service hours, leased/lease expiry, laid-up flags, repair resume ids | `src/farmbench/tools/registry/machinery.ts#machineryToolEntries`, `get_machinery_status` entry (fields at lines ~780–830) |
| Tool availability | `sell_machine` is registered at order 45, phase `M/A/E`, with no `available(state)` predicate | `src/farmbench/tools/registry/machinery.ts` (entry at 1457–1606) |

The fixed-seed probe confirms the orientation surface is populated on a real opening state: machinery bucket 5,130,000¢ of NAV 22,511,000¢ across 10 machines, with quote/book pairs readable for every machine.

## What works

- Before a sale the agent can see machine condition (`observation.infrastructure.machines`), book value and a condition-derived resale estimate (`observation.sales.assetSales.machines`), and a much richer status view on demand.
- The sale opportunity names its enabling tool (`sell_machine`) and the status view names `repair_machine` when a machine is grounded (`condition < 40` or `outOfService`), so an agent can find the repair→sell path.
- The tools are phase-gated consistently with `lat.md/simulation.md#Phase clock`: `sell_machine` runs mornings/afternoon/evening, never on the non-interactive Night.

## What is broken or missing for an AI agent

1. **The sale slice omits `condition`.** `sales.assetSales.machines` publishes quote and book but not the condition that drives the quote; condition lives in a different slice, so an agent must join two views (`observe-views.ts` 1889–1899 vs ~2802–2822) or call `get_machinery_status`.
2. **Two age bases in one status payload.** `get_machinery_status` publishes `saleQuoteCents: machineSaleQuoteCents(machine)` (hours-proxy age) next to `estimatedAgeYears: machineAgeYearsAt(machine, state.clock)` (calendar age) at machinery.ts:816/819. Settlement uses the clock (`sell_machine`, machinery.ts:1522). See stage 5.
3. **No buyer-terms or grade outcome exists for used equipment.** The only pre-sale terms are the fixed house settlement (3% commission + 15,000¢ transport, `auctionSettlement`) or the seeded auction. There is no dealer bid, negotiation, or grade outcome for a machine, and `COUNTERPARTY` (`src/farmbench/engine/reputation.ts` 16–40) has no dealer key, so no buyer standing is read or moved. That is a deliberate narrowness, but it means the persona's "buyer terms" stage has nothing to reconcile.

## How to fix

- Add `condition`, `fullConditionValueCents` and `delivered` to the machine rows in `buildSalesObservationSlices` (`observe-views.ts` ~1889) so one read carries the full quote chain.
- Pass `state.clock` into the status tool's `machineSaleQuoteCents` call (`machinery.ts:816`) or drop acquisition-date aging from settlement so one age authority is used everywhere.
- If a buyer market is intended for this persona, add a dealer/auction counterparty with a persisted standing key; otherwise document the house-liquidation-only contract in the prompt and the tool description.
