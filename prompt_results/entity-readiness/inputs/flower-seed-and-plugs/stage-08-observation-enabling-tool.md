# Stage 8 — Observation and the enabling tool

**Result: fully functional** (seed-shortage disclosure lives in `get_input_market`
and plant-order rejection codes; core `buildObservation` carries `pendingInputs`).
Gates: **E/R/X/F/O/S/P pass.**

## Evidence matrix

| Claim | Exact source symbol | Class |
|---|---|---|
| `buildObservation` publishes `pendingInputs` as scheduled `input_delivery` items with `productId`, `quantity`, `dueDay`, `dueYearIndex`, sorted by due date | `engine/observe.ts#buildObservation` (4054–4070); `engine/observe-views.ts#buildObservationViews` pendingInputs projection (4537–4555) | source-verified |
| A compact/logistics view counts pending `input_order`/`fuel_delivery` items — legacy keys; the authoritative Observation uses the `input_delivery` projection above | `engine/observe.ts` (341–344) | source-verified |
| `get_input_market` exposes `inputOrdersInTransitCents`, `scheduledInputOrders` and `SEED_INVENTORY_SHORTAGE` alerts with `workOrderId`, `productId`, required/available quantities and `enablingTool: order_input` | `engine/input-market.ts#inputMarketObservation` (1574–1621); `tools/registry/market-input-read.ts#inputMarketExtras` (33–43); `tools/registry/markets.ts` (2077) | source-verified |
| Published refuge terms (`requiredRefugePct = 20`, `enablingTool = order_input`) are disclosed by the same read path | `input-market.ts#REFUGE_ENABLING_TOOL` (1159), `#REQUIRED_REFUGE_PCT` (1158); `market-input-read.ts` | source-verified |
| Lead time/Eta are disclosed by `scheduledInputEta`/`inputMarketQuote` using `inputDeliveryEtaTick` | `tools/registry/market-input-quote.ts#scheduledInputEta`, `#inputMarketQuote`; `lat.md/marketing-channels.md#Input market quote derivation#Scheduled input ETA` | source-verified |
| Plant-order gate returns `INSUFFICIENT_INVENTORY` with `enablingTool: order_input`, and scheduler emits `SEED_INVENTORY_SHORTFALL` with the same enabling tool | `input-market.ts#requireSeedInventoryForPlantOrder` (1458–1470); `engine/scheduler/index.ts` (1465–1475) | source-verified |
| `availableToolsForState` applies phase, `available`, prerequisite, external-labor and livestock gates; it does not hide `order_input` or plant tools once their phase/domain gates pass | `tools/registry.ts#availableToolsForState` (1054–1088) | source-verified |
| Enabling-tool hints are validated against the live registry so a text-only agent never follows a phantom id | `engine/enabling-tool-integrity.ts#validateRegisteredToolReference`; `tools.md#Tool contracts and perception` | source-verified |

## Complete trace

- **Public tool/action and schema.** `get_observation`, `get_input_market`, `get_fields`, `get_inventory`, `get_work_orders`, `get_seed_population_guide`; plant tool `create_planting_work_order`.
- **Registration and availability.** Reads are phase `*` in `observe`/`observability`/`markets` groups; `get_input_market` is the `markets` read entry that spreads `inputMarketExtras`.
- **Handler → engine mutation.** Reads project state without mutation. The enabling chain is: shortage alert / rejection code → `order_input` → delivery → plant order → `activate_work_order` if queued.
- **Scheduler/Night caller.** Observation is rebuilt per provider round; scheduler emits the shortage code at dispatch when seed is missing.
- **Persisted state and invariants.** `state.scheduled`, `state.inventory`, `state.workOrders[].effectData`, `state.notices`; enabling-tool names validated against registry.
- **Observation/alert.** On-order seed with due day in `pendingInputs`; in-transit cash and shortage alerts in `get_input_market`; lead time in quote ETA; crop identity in alert `productId` (`seed-<cropId>`).
- **Ledger/NAV settlement.** No settlement in observation; advisory labels (`settlementInput: false`) keep it distinct from posting values (`tools.md#Observations`).
- **Exact source symbols.** As in the evidence matrix.

## Note

The seed-shortage/identity/lead-time disclosure is concentrated in the
dedicated `get_input_market` tool rather than in the compact core observation,
but it is provider-visible and every alert names `order_input`, so the seed
order → plant enabling loop is discoverable and recoverable.
