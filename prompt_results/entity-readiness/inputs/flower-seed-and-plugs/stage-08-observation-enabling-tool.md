# Stage 8 — Observation and the enabling tool

## Scope

Verify `buildObservation` and `availableToolsForState` disclose on-order and in-inventory
seed, lead time, crop identity, and the next enabling tool (plant order); verify
`REFUGE_ENABLING_TOOL`-style gates require the seed lot before planting.

## Evidence matrix

| Gate | Result | Evidence |
|---|---|---|
| `availableToolsForState` exposes `order_input` | PASS | no `available` predicate; permissive in every phase the tool admits (`M/A/E`) |
| `availableToolsForState` exposes `plant_field` | PASS | `src/farmbench/tools/registry/field-work.ts:255`; no seed predicate, so the plant tool is listed and then the handler gates on seed |
| Seed gate before planting | PASS | `registry-work-order-planting.ts` calls `requireSeedInventoryForPlantOrder` (line 1676 / 2241); shortfall → `INSUFFICIENT_INVENTORY` + `enablingTool: 'order_input'` |
| Queued-order recheck | PASS | scheduler `SEED_INVENTORY_SHORTFALL` + `enablingTool: order_input` |
| On-order seed disclosed in Observation | **FAIL** | `buildObservation` (`observe.ts:5509`) `pendingInputs` only counts `input_order` / `fuel_delivery` (`observe.ts:467`), not `input_delivery`; no seed-order delivery, ETA or `inputOrdersInTransitCents` field reaches the main Observation |
| Seed-shortage alerts in Observation | **FAIL** | `seedShortageAlerts` exist only in `inputMarketObservation` via `get_input_market` (`market-input-read.ts`) and are not merged into `buildObservation` |
| In-inventory seed disclosed | PARTIAL | `get_inventory` / `get_input_market` show seed lots; the main Observation does not specifically surface seed lots/quantities |
| Lead time in order response | PASS | `order_input` returns `dueDay`, `dueYearIndex`, `etaTick`; `delivery` text warns not to plant before |
| Crop identity on lot | PARTIAL | productId carries the crop (e.g. `seed-cut_flowers`), visible via inventory read, but no explicit crop identity field |
| Enabling tool naming | PARTIAL | `inputMarketObservation` uses `REFUGE_ENABLING_TOOL` ('order_input') for seed shortage — correct value, misleading constant |
| Next enabling tool after shortage | PASS | `INSUFFICIENT_INVENTORY` payload has `enablingTool: 'order_input'` |

## Trace

1. `src/farmbench/tools/registry.ts#availableToolsForState` (line 1092) filters
   `toolsForPhase(phase)` by `isAgentAdmitted`, optional `available` predicate, optional
   `prerequisite` domain, and livestock/contractor special cases. `order_input` and
   `plant_field` have no seed condition.
2. `plant_field` → `createPlantingWorkOrder` → `requireSeedInventoryForPlantOrder`
   → `INSUFFICIENT_INVENTORY` with `enablingTool: 'order_input'`.
3. `get_input_market` handler (`src/farmbench/tools/registry/markets.ts:2530`) spreads
   `inputMarketExtras(state)` → `inputMarketObservation` → `inputOrdersInTransitCents`,
   `scheduledInputOrders`, `seedShortageAlerts` (one per active plant order).
4. `src/farmbench/engine/observe.ts#buildObservation` builds pending inputs only from
   `kind: 'input_order' | 'fuel_delivery'` — seed deliveries (`input_delivery`) are omitted.
5. Notices on the order/plant path (`SEED_INVENTORY_SHORTAGE`, `INPUT_ETA_REVISED`,
   `INPUT_DELIVERY_LATE`) persist on `state.notices` and are surfaced through the generic
   notices channel, but not as a seed-specific observation slice.

## Findings

- **FLW-06 (Medium)** — the main Observation does not disclose seed deliveries in transit,
  their ETA, or `seedShortageAlerts`; the agent only sees them if it calls
  `get_input_market`. A seed order can be paid for and the planting prerequisite is enforced
  at the handler, but the primary read never tells the agent that it is waiting on seed.
- **FLW-15 (Low)** — seed shortfall alerts use the `REFUGE_ENABLING_TOOL` constant
  (`'order_input'`) for a dedicated seed-shortage alert; use a seed-specific name.

## Fixes

- In `src/farmbench/engine/observe.ts#buildObservation` (context around line 467 and the
  returned object): add an `inputMarket` slice (or extend `pendingInputs`) built from
  `inputMarketObservation(state)` so `inputOrdersInTransitCents`, `scheduledInputOrders`
  and `seedShortageAlerts` appear in every Observation, and add a per-crop seed inventory
  summary (productId → quantity, unit).
- Add a `SEED_ENABLING_TOOL = 'order_input'` constant in
  `src/farmbench/engine/input-market.ts` and use it in `inputMarketObservation`.
- In `src/farmbench/tools/registry.ts#availableToolsForState`, when a plant work order is
  active and short seed, keep `plant_field` visible but surface `seedShortageAlerts` in the
  tool listing (or document the ordering prerequisite explicitly).

## Regression scenarios

- Positive: after ordering 45,000 `seed-cut_flowers` and advancing a day, an Observation
  shows the in-transit/late status until delivery and a seed-shortage alert resolves when
  the lot lands.
- Negative: with an active `cut_flowers` plant order and no seed, the observation must name
  `SEED_INVENTORY_SHORTAGE` and `enablingTool: order_input` rather than silently omitting
  the dependency.

## Status

- Evidence class: **source-verified**
- Runtime probe: not performed
- Outcome: **Partially functional** (gate works; main Observation does not disclose it)
