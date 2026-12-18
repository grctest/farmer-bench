# Stage 2 — Bulk tiers and purchase

**Stage verdict: Partially functional.** Integer litres, the 500/1,000 L tier ladder, the delivery fee, catalog/macro/shock quote and caller-price rejection are real. Purchase via `refuel` (no `machineId`), pump refuel and machine fill share one quote authority (`dieselQuoteCentsPerL`). However `refuel` never consults rationing, supplier strike, or supplier standing that `order_input` diesel applies, and it posts cash from the mirror instead of the ledger.

## Trace

| Gate | Current implementation | Exact symbol | Class |
|---|---|---|---|
| Public tool / schema | `refuel`: order 73, domain `machinery`, action `refuel`, phase `M/A/E`; generated schema admits `machineId`/`machine_id`, `litres`, `source`, `grade`, `action` | `src/farmbench/tools/registry/machinery-logistics.ts#refuelToolEntry`; `src/farmbench/tools/input-schema-fallbacks.json#refuel` | source-verified |
| Registration | One `name: 'refuel'` in source; re-exported once in `machineryToolEntries`; `TOOL_REGISTRY` throws on duplicates | `src/farmbench/tools/registry/machinery.ts#machineryToolEntries` (~2038), `src/farmbench/tools/registry.ts#TOOL_REGISTRY` (~907–917) | source-verified |
| Availability | No prerequisite; phase M/A/E; admitted by `providerVisibleTools`/`availableToolsForState` | `src/farmbench/tools/registry.ts#providerVisibleTools`, `#availableToolsForState` | source-verified |
| Handler args | `litres` must be positive safe integer; `source` ∈ {`yard`,`pump`}; `grade` ∈ {`summer`,`winter`} request label only; caller price keys are not in schema | `src/farmbench/tools/registry/machinery-logistics.ts#refuelToolEntry` invoke (~805–843) | source-verified |
| Quote authority | Catalog `diesel` base (120 c/L), `supplyShockPriceMultiplier` for `fuel`/`diesel`, macro corn coupling; published fallback 120 | `src/farmbench/engine/machinery.ts#dieselQuoteCentsPerL`, `src/farmbench/engine/fuel-pricing.ts#DIESEL_PRICE_CENTS_PER_L` | source-verified |
| Tier ladder | 1,000 L → 5%, 500 L → 2%, no stacking; fee 15 c/L; `fuelDeliveryCostCents` floors base at 120 | `src/farmbench/engine/fuel-pricing.ts#FUEL_BULK_DISCOUNT_TIERS`, `#fuelBulkDiscountRate`, `#fuelDeliveryCostCents`, `#FUEL_DELIVERY_FEE_CENTS_PER_L` | source-verified |
| Branches | No `machineId` → `orderYardFuel` (next-morning yard delivery); `machineId` + `source:'pump'` → `fuel_expense`/cash at pump premium; `machineId` + `source:'yard'` → FIFO lot draw + shortfall delivery | `src/farmbench/tools/registry/machinery-logistics.ts#refuelToolEntry`, `#orderYardFuel`, `#scheduleFuelDelivery` | source-verified |
| `order_input` parity | `order_input` (order 51, M/A/E, inputs) → `placeInputOrder` → `supplierOrderFill`: stock cap, strike, rationing, shock multiplier, macro, standing, supplier price-shock, supplier bulk tiers, prepaid delivery | `src/farmbench/tools/registry/inputs.ts#inputsToolEntries`, `src/farmbench/engine/input-market.ts#placeInputOrder`, `#supplierOrderFill` | source-verified |
| Caller-price rejection | Neither `refuel` nor `order_input` accepts a price argument; pump `grade` is echoed as ignored when a machine is filled from the yard | `src/farmbench/tools/input-schema-fallbacks.json#refuel`, `src/farmbench/tools/registry/inputs.ts#inputActionSchema`, `machinery-logistics.ts` (~835–836) | source-verified |
| Engine mutation / settlement | Pump and delivery post balanced ledger entries; yard draw credits `inventory` by consumed book value; delivery debits `prepaid_expenses` | `machinery-logistics.ts` (~932–948, ~1080–1098, ~1273–1285) | source-verified |
| Invariants | Positive safe integer litres, capacities, unique delivery/lot ids via `uniqueNoticeId`; horizon guard on day 365 | `machinery-logistics.ts#deliveryOutsideHorizon`, `#nextMorning`, ~1265–1272 | source-verified |

## Evidence matrix

| Claim | Evidence class | Source |
|---|---|---|
| Bulk tiers are 2%/5% at 500/1,000 L, no stacking | source-verified | `fuel-pricing.ts#FUEL_BULK_DISCOUNT_TIERS`, `#fuelBulkDiscountRate` |
| 1,000 L delivered cost = 1,000 × (120+15) × 0.95 = 128,250 c; pump refuel pays 135+20 = 155 c/L before any shock | source-verified (arithmetic) | `fuel-pricing.ts#fuelDeliveryCostCents`, `machinery.ts#ELEVATOR_PUMP_PREMIUM_CENTS_PER_L` |
| `refuel` and `order_input` share the catalog/shock/macro base but not rationing, supplier standing, or supplier strike | source-verified | `machinery.ts#dieselQuoteCentsPerL` vs `input-market.ts#supplierOrderFill` (~705–803) |
| `refuel` funds check and cash write use `state.finance.cashCents`, not `accountBalanceCents(ledger,'cash')` | source-verified | `machinery-logistics.ts` (~921, ~967, ~1014, ~1365, ~1292) |
| `placeInputOrder` recomputes cash from the ledger after posting | source-verified | `src/farmbench/engine/input-market.ts` (~952, ~972) |
| Dispatcher validation/normalization/idempotency precede the handler | source-verified | `dispatcher.ts#invokeToolCore` (~1346–1381), `invokeToolDispatch` (~1039–1043, ~1069) |

## Open findings touching this stage

- **FL-02 (High)** — no rationing in refuel paths; `order_input` diesel has it.
- **FL-03 (High)** — direct `finance.cashCents` writes in pump refuel, yard-order and scheduled delivery.
- **FL-01 (Critical)** — purchase and burn double-post the expense and the inventory credit.
- **FL-07 (High)** — `refuel_generator` prices at the flat fallback and never draws yard stock.

## Verdict

Exposed/reachable/executed: **pass**. Effective (single price authority, integer/capacity integrity): **pass**. Settlement parity and trust boundary: **partial** (FL-01, FL-02, FL-03). No runtime or profitability claim.
