# Verification

Re-derived on 2026-12-29 from the current tree for
`prompts/scenario-prompts/82-fuel-logistics-farmer.md`.

## Method

- Source-first: read the required `lat.md/` docs, then traced
  `TOOL_REGISTRY` → `providerVisibleTools` / `exportToolSchemas` →
  `availableToolsForState` → `validateToolArgs` / `normalizeToolArgKeys` →
  `invokeTool` → handler → engine mutation → scheduler/Night → observation →
  ledger/NAV → invariants.
- No `bun test`, no full check chain, no live model provider, no fixed-seed
  dispatcher probe (no operator authorization). No files under `src/`, `tests/`,
  catalogs, config or `lat.md/` were modified.
- Evidence class for every claim in this report: **source-verified**. No
  `runtime-probed` or `committed-artifact` claims were added. Historical items
  (prior audit IDs F1/F2/F3) are labelled **historical** where referenced; the
  current state of each was re-derived from source.

## Context recorded

| Field | Value |
|---|---|
| Seed | Not bound — no runtime probe executed |
| Ruleset | `realism_v1` (`src/farmbench/engine/run-config.ts`) |
| Opening scenario | `standard` (canonical; `src/farmbench/engine/state/opening-scenarios.ts#CANONICAL_OPENING_ID`) |
| Horizon | 365-day crop year, 4 phases/day (`src/farmbench/core/calendar.ts`) |
| Opening diesel | 1,000 L at 120 c/L, summer, clean (`src/farmbench/engine/scenario.ts#OPENING_DIESEL_LOT`) |

## Anchor resolution

### Section-4 named symbols

| Symbol | Owner | Resolved |
|---|---|---|
| `FUEL_BULK_DISCOUNT_TIERS` | `src/farmbench/engine/fuel-pricing.ts` | yes (exported) |
| `fuelBulkDiscountRate` | `src/farmbench/engine/fuel-pricing.ts` | yes (exported) |
| `fuelDeliveryCostCents` | `src/farmbench/engine/fuel-pricing.ts` | yes (exported) |
| `dieselQuoteCentsPerL` | `src/farmbench/engine/machinery.ts` | yes (exported) |
| `machineFuelBurnL` | `src/farmbench/engine/machinery.ts` | yes (exported) |
| `machineWeightFuelUpliftPct` | `src/farmbench/engine/machinery.ts` | yes (exported) |
| `fuelBurnAgainstReserve` | `src/farmbench/engine/machinery.ts` | yes (exported) |
| `lowFuelReserveObservation` | `src/farmbench/engine/machinery.ts` | yes (exported) |
| `refuelTank` | `src/farmbench/engine/machinery.ts` | yes (exported, overloaded) |
| `YARD_TANK_CAPACITY_L` | `src/farmbench/engine/machinery.ts` | yes (exported, 2000) |
| `FUEL_TANK_RESERVE_L` | `src/farmbench/engine/machinery.ts` | yes (exported, 5) |
| `refuelToolEntry` | `src/farmbench/tools/registry/machinery-logistics.ts` | yes (exported, order 73) |
| `machineryToolEntries` | `src/farmbench/tools/registry/machinery.ts` | yes (exported) |
| `inputsToolEntries` | `src/farmbench/tools/registry/inputs.ts` | yes (exported) |
| `placeInputOrder` | `src/farmbench/engine/input-market.ts` | yes (exported) |
| `createMachinerySystem` | `src/farmbench/engine/machinery-system.ts` | yes (exported) |
| `deliverDueFuel` | `src/farmbench/engine/machinery-system.ts` | yes, module-local (line 1198; not exported — no external consumer needed) |
| `postWorkOrderCosts` | `src/farmbench/engine/scheduler/index.ts` | yes (exported) |
| `supplyShockPriceMultiplier` | `src/farmbench/engine/supply-shocks.ts` | yes (exported) |
| `rationedSupplyQuantity` | `src/farmbench/engine/supply-shocks.ts` | yes (exported) |
| `buildObservation` | `src/farmbench/engine/observe.ts` | yes (exported) |
| `postLedgerEntry` | `src/farmbench/engine/ledger.ts` | yes (exported) |
| `scoreFarmRun` | `src/farmbench/engine/scoring.ts` | yes (exported) |
| `assertStateInvariants` | `src/farmbench/engine/state/invariants.ts` | yes (exported) |
| `COLD_WEAR_MULTIPLIER` | `src/farmbench/engine/machinery.ts` | yes (exported, 4) |
| `COLD_START_UPSET_PCT` | `src/farmbench/engine/machinery.ts` | yes (exported, 0.25) |

### Docs and tool surfaces read

`lat.md/` non-test docs read: `machinery-labor.md`, `scheduler.md`,
`events-markets.md`, `environmental-systems.md`, `land-water.md`, `finance.md`,
`finance-night.md`, `enterprise-economics.md`, `scoring.md`, `tool-catalog.md`,
`tool-plumbing.md`, `validity-evidence.md`, `lat.md`, `provenance-integrity.md`,
plus root `README.md` and `CHANGELOG.md` (head).

Tool registry checks:
- `providerVisibleTools` / `exportToolSchemas` admit `refuel`, `order_input`,
  `get_machinery_status`, `get_input_market`, `get_supply_shocks`,
  `get_action_capacity`, `get_observation`, `get_inventory`; no duplicate
  registry names (`TOOL_BY_NAME` throws on duplicates).
- `refuel` generated schema admits `machineId`/`machine_id`, `litres`, `source`,
  `grade`; `order_input` admits `product`/`item`, `quantity`/`qty`, `supplier`.
- Phase availability: `refuel` and `order_input` are `M/A/E`; all read tools
  used here are `*`.

## Evidence ledger

| Claim family | Evidence class | Anchors |
|---|---|---|
| Fuel pricing tiers/fee/formula | source-verified | `fuel-pricing.ts#FUEL_BULK_DISCOUNT_TIERS`, `#fuelBulkDiscountRate`, `#fuelDeliveryCostCents`; `machinery.ts#dieselQuoteCentsPerL` |
| Yard/machine capacities and reserve | source-verified | `machinery.ts#YARD_TANK_CAPACITY_L`, `#FUEL_TANK_RESERVE_L`, `#refuelTank`, `#fuelBurnAgainstReserve`, `#lowFuelReserveObservation`; `machinery-logistics.ts#refuelToolEntry` |
| Delivery scheduling and arrival | source-verified | `machinery-logistics.ts#scheduleFuelDelivery`, `#orderYardFuel`; `machinery-system.ts#deliverDueFuel` |
| Burn and dry-tank pause | source-verified | `machinery-system.ts#createMachinerySystem`; `machinery.ts#machineFuelBurnL`, `#machineWeightFuelUpliftPct` |
| Shared burn/purchase price (F1 resolved) | source-verified | `scheduler/index.ts#postWorkOrderCosts` |
| Shock pricing | source-verified | `supply-shocks.ts#supplyShockPriceMultiplier`; `machinery.ts#dieselQuoteCentsPerL` |
| Shock rationing gap (F2) | source-verified | absence of `rationedSupplyQuantity` call in `machinery-logistics.ts` |
| `order_input` diesel ungraded | source-verified | `input-market.ts#deliverDueInputOrders` (lot shape) + `machinery-logistics.ts#consumeDiesel` / `ungraded` refusal |
| Cash write (F3) | source-verified | `machinery-logistics.ts` pump branch and `scheduleFuelDelivery` |
| Observation / alerts / NAV / invariants | source-verified | `observe.ts#buildObservation`; `observe-views.ts`; `scoring.ts#scoreFarmRun`; `invariants.ts#assertStateInvariants` |
| Runtime behaviour | **not re-probed** | No fixed-seed dispatcher probe was executed |

## Verification verdict

- Technical support: **partial** — the primary `refuel` loop is source-complete;
  the shock-rationing parity (F2) and the `order_input` diesel burn path (F-02)
  are open, and F3 remains.
- Economic viability: **not verified** — no runtime probe; source arithmetic is
  not used to claim profitability.
- Overall: **Partially functional**.

## Post-remediation verification (2026-12-31)

### Changes verified

- `src/farmbench/tools/registry/machinery-logistics.ts`: F-01 rationing,
  F-03 ledger cash, F-06 fuel quality stamp.
- `src/farmbench/engine/input-market.ts`: F-02 diesel grade stamp, F-09
  duplicate-lot dedupe.
- `src/farmbench/tools/registry/market-input-quote.ts`: F-07 `fuel_delivery`
  in-transit.
- `src/farmbench/engine/observe.ts`: F-08 `input_delivery` pending count.
- `src/farmbench/engine/fuel-pricing.ts`: F-10 removed 120 c/L delivery floor.
- `src/farmbench/engine/machinery-system.ts`: F-05 implement calibration in the
  Night draw.
- `src/farmbench/tools/registry/scheduler.ts`: F-04 `governingConstraints` /
  `fuelBuffer` in `get_action_capacity`.
- `src/farmbench/tools/registry/machinery.ts`: F-11 yard fuel in
  `get_machinery_status`.
- `src/farmbench/engine/state/invariants-extra.ts` +
  `src/farmbench/engine/state/invariants.ts`: F-12 `fuel_delivery` validation
  and yard-diesel cap invariant.
- `tests/fuel-pricing.test.ts`: updated to the no-floor contract (F-10).
- `tests/unit/agent-readiness-v6-fuel-logistics-farmer.test.ts`: new regression
  suite covering F-01..F-12.

### Commands and results

| Command | Result |
|---|---|
| `timeout 180 bun test tests/unit/agent-readiness-v6-fuel-logistics-farmer.test.ts` | 16 pass / 0 fail |
| `timeout 180 bun test tests/fuel-pricing.test.ts tests/unit/w3-fuel.test.ts` | 20 pass / 0 fail |
| `timeout 180 bun test tests/unit/engine/supply-shock-lifecycle-expiry.test.ts` | 9 pass / 0 fail |
| `timeout 180 bunx biome check <touched files>` | 0 errors (lint warnings only, pre-existing) |

### Environment note

Two unrelated suites (`tests/unit/runner/machinery-09-tools.test.ts` and
`tests/unit/engine/input-macro-stockout.test.ts`) show pre-existing failures
unrelated to these changes: e.g. the opening `utility_tractor_75` reports
`fuelTankL === fuelCapacityL === 70` so the legacy `winter grade` test receives
`TANK_FULL`, and the input-macro test builds an `evening` clock without
matching ticks (`INVARIANT_VIOLATION` on `[clock]`). Neither touches the fuel
code paths changed here, and neither was modified.

### Economic viability

Still **not verified** — no fixed-seed 365-day dispatcher run was executed.

