# Stage 3 - Bulk fuel

Trace `refuel` with and without `machineId`, `source=yard|pump`, and `grade=summer|winter`: bulk tiers, 2,000 L yard capacity, reserve floor, delivery, cash posting, and machine-tank limits.

Verdict: **Not functional** for the bulk-fuel edge (source-verified).

## Evidence matrix

| Gate | Evidence | Class |
|---|---|---|
| Exposed | One `refuel` tool: `src/farmbench/tools/registry/machinery-logistics.ts#refuelToolEntry` (`machinery-logistics.ts:828-1215`), domain `machinery`, phase M/A/E. No `buy_fuel` tool exists. |
| Aliases | `machineId` (mirrored from `machine_id` by `normalizeToolArgKeys`), `litres`, `source`, `grade`. |
| Reachable | Needs litres as a positive safe integer; yard stock or cash for the pump. |
| Yard capacity | `YARD_TANK_CAPACITY_L = 2000` (`src/farmbench/engine/machinery.ts:1455`) enforced on the delivery path via on-hand + incoming + requested (`machinery-logistics.ts:1100-1115`, `:1390-1400`). |
| Bulk tiers | `FUEL_BULK_DISCOUNT_TIERS` 2% from 500 L, 5% from 1,000 L (`src/farmbench/engine/fuel-pricing.ts:15-34`), applied in `fuelDeliveryCostCents` (`:42-55`). |
| Reserve floor | `FUEL_TANK_RESERVE_L = 5`; usable litres and low-reserve alert are published (`machinery.ts:1460-1553`); burn stops at the reserve (`:1556-1580`). |
| Tank limits | `fill = min(litres, capacity - tankBefore)` with a winter-swap exception (`machinery-logistics.ts:932-950`). |
| Cash posting | Pump path: `fuel_expense`/`cash`. Yard path: consumed inventory value to `fuel_expense`, and delivery prepaid to `prepaid_expenses` (`:965-1035`, `:1290-1360`). |
| Delivery | `scheduleFuelDelivery` writes a `fuel_delivery` row for next morning; `deliverDueFuel` (`src/farmbench/engine/machinery-system.ts:1140-1210`) settles prepaid into an inventory lot. |
| **Grade** | Yard draws require every drawn lot to carry a persisted `fuelGrade` (`machinery-logistics.ts:1040-1075`, `persistedFuelGrade` `:1450-1475`). Only the opening scenario stamps `fuelGrade: 'summer'` (`src/farmbench/engine/scenario.ts:611`). Fuel deliveries and `order_input` diesel lots are created without any grade (`machinery-system.ts:1180-1205`; `src/farmbench/engine/input-market.ts:1080-1100`), so once the opening stock is gone, every machine yard refuel fails `VALIDATION_ERROR` "drawn diesel lot has no persisted fuel grade". (F-01) |
| **Winter swap** | On a full tank, `winterSwap` charges `min(litres, capacity)` but leaves the tank level unchanged and stamps `winterDiesel` + clears `coldStartRiskPct` (`machinery-logistics.ts:936-950`, `:986-1000`, `:1060-1090`). (F-02) |
| Cap bypass | `pendingFuelLitres` counts only `fuel_delivery`; diesel bought through `order_input` (`input_delivery`) is not counted, so the 2,000 L yard cap can be exceeded. (F-06) |

## Trace

- `refuel { machineId }` -> yard FIFO draw -> grade check -> machine tank/winter stamp -> ledger.
- `refuel {}` -> yard restock: capacity check -> next-morning prepaid delivery (bulk tier applied).
- `refuel { machineId, source: 'pump', grade: 'winter' }` -> direct cash purchase at quote + 20 c/L premium; the only path that can set a winter stamp from a caller label.
- Cold-start protection: `winterDiesel` and `coldStartRiskPct` are read by the burn/wear path through `stampMachineFuelQuality`/`fuelQualityUpliftPct` (`machinery.ts:2280-2330`).

## Defects

- **F-01 (High)**: delivered/ordered diesel is ungraded and unusable in machines.
- **F-02 (Medium)**: winter swap charges fuel it never adds and grants a winter stamp on summer stock.
- **F-05 (Low)**: pump refuel updates cash by subtraction (`machinery-logistics.ts:1012-1020`).
- **F-06 (Low)**: yard cap bypass through `order_input`.
