# Stage 4 — Delivery

**Stage verdict: Partially functional.** Next-morning `fuel_delivery` scheduling, prepaid expense posting, pending-capacity accounting, morning lot creation and duplicate-delivery protection are all live. The one defect is cash-authority: the order paths subtract from `finance.cashCents` directly instead of recomputing from the posted ledger balance.

## Trace

| Gate | Current implementation | Exact symbol | Class |
|---|---|---|---|
| Scheduling entry | `refuel` with no `machineId` → `orderYardFuel`; yard shortfall on a machine fill → `scheduleFuelDelivery` | `src/farmbench/tools/registry/machinery-logistics.ts#refuelToolEntry`, `#orderYardFuel`, `#scheduleFuelDelivery` | source-verified |
| Prepaid posting | `prepaid_expenses` debit / `cash` credit for the full delivered cost; tier/discount from `fuelDeliveryCostCents` | `machinery-logistics.ts#scheduleFuelDelivery` (~1262–1285) | source-verified |
| Cash guard / write | `state.finance.cashCents < costCents` guard, then `cashCents: state.finance.cashCents - costCents` | `machinery-logistics.ts` (~921, ~1014, ~1365, ~1292) | source-verified |
| Scheduled record | `id` from `uniqueNoticeId('FUEL-...')`, lot id from `uniqueNoticeId('FUEL-LOT-...')`, `kind:'fuel_delivery'`, `productId:'diesel'`, `unit:'L'`, `amountCents`, `quantity`, `supplierId:'fuel-depot'` | `machinery-logistics.ts#scheduleFuelDelivery` (~1265–1307) | source-verified |
| Horizon guard | `deliveryOutsideHorizon` refuses day-365 orders (`LIMIT_REACHED`) so prepaid cash cannot be stranded in year 2 | `machinery-logistics.ts#deliveryOutsideHorizon`, `#nextMorning` | source-verified |
| Morning caller | `createMachinerySystem` calls `deliverDueFuel` first, before repair/burn passes; only `clock.phase === 'morning'` | `src/farmbench/engine/machinery-system.ts#createMachinerySystem` (~264–269), `#deliverDueFuel` (~1124–1140) | source-verified |
| Lot creation / settlement | `inventory` debit / `prepaid_expenses` credit, new diesel lot with `fuelGrade:'summer'`, `valueCents = amountCents`, `storageStructureId:'fuel_tank'`; scheduled row removed | `machinery-system.ts#deliverDueFuel` (~1156–1204) | source-verified |
| Duplicate protection | If a lot with `inventoryLotId` already exists, the scheduled row is removed and no posting occurs; `uniqueNoticeId` keeps ids unique | `machinery-system.ts#deliverDueFuel` (~1149–1155); `machinery-logistics.ts` (~1265–1272) | source-verified |
| Notice | `NOTICE-FUEL-DELIVERED-<id>` with code `FUEL_DELIVERED` | `machinery-system.ts#deliverDueFuel` (~1193–1203) | source-verified |
| Comparison with input delivery | `order_input` → `placeInputOrder` also posts `prepaid_expenses`/cash and schedules `input_delivery`; `deliverInputOrders` similarly converts to lots. Fuel uses a separate `fuel_delivery` kind and a separate morning caller | `src/farmbench/engine/input-market.ts#placeInputOrder` (~921–975), `#deliverInputOrders` (~1055–1116) | source-verified |
| NAV settlement | Prepaid bucket reads `prepaid_expenses` + `prepaid_taxes`; inventory bucket reads lot values; cash bucket reads `state.finance.cashCents` | `src/farmbench/engine/scoring.ts#collectRawSums` (~812–814, ~839–841) | source-verified |

## Evidence matrix

| Claim | Evidence class | Source |
|---|---|---|
| Delivery is prepaid at order time and converts to a lot on the next morning | source-verified | `machinery-logistics.ts#scheduleFuelDelivery`; `machinery-system.ts#deliverDueFuel` |
| Rationing/strike/standing are absent from this path | source-verified | grep: `rationedSupplyQuantity` callers are `input-market.ts`, `market-input-quote.ts`, `supply-shocks.ts` only |
| Cash mirror diverges from the single-authority convention | source-verified | `machinery-logistics.ts` (~1292) vs `input-market.ts` (~972), `machinery-system.ts` (~2209), `finance-system.ts` (~105) |
| Once-only conversion survives replay/retry | source-verified (static) | lot-id existence check + removal of scheduled row |
| Duplicate notice ids are avoided | source-verified | `uniqueNoticeId` |
| A day-365 delivery cannot leave stranded prepaid cash | source-verified | `deliveryOutsideHorizon` |

## Open findings touching this stage

- **FL-03 (High)** — cash mirror written directly in the order paths.
- **FL-02 (High)** — no rationing cap on the quantity ordered.
- **FL-06 (Medium)** — incoming litres count against capacity but no reserve floor.

## Verdict

Executed/effective/durable: **pass** (static). Observable: **partial** (count only). Settlement authority: **partial** (FL-03). No runtime claim.
