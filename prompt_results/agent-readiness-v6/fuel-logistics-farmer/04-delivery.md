# Stage 4 - Delivery

Source-only: no probe. Claims **source-verified**.

| Element | Source | Detail |
| --- | --- | --- |
| Scheduling | `scheduleFuelDelivery` (`machinery-logistics.ts:1288`) | Next-morning due date (`nextMorning`), scheduled item `fuel_delivery` with `inventoryLotId`, `quantity`, `unit: 'L'`, `supplierId: 'fuel-depot'`, `amountCents`. |
| Prepaid posting | same | `prepaid_expenses` debit / `cash` credit for `costCents`; cash written as `state.finance.cashCents - costCents` (FG-3). |
| Pending-capacity accounting | `pendingFuelLitres` includes scheduled fuel deliveries in yard capacity checks. | Yes |
| Morning delivery | `src/farmbench/engine/machinery-system.ts#deliverDueFuel` (called from the machinery system, line 271) | Morning only; delivers items due on or before today; posts `inventory` debit / `prepaid_expenses` credit; appends the lot with `storageStructureId: 'fuel_tank'`; removes the scheduled item; emits `FUEL_DELIVERED`. |
| Duplicate-delivery protection | same | If a lot with the scheduled `inventoryLotId` already exists, the item is removed without a second posting. |
| Lot grade | same | **No `fuelGrade`/`grade` is stamped** on the delivered lot (FG-1). |
| Pump premium vs delivery | `refuel` pump path: `dieselCentsPerL + ELEVATOR_PUMP_PREMIUM_CENTS_PER_L (20)` vs delivery `+15 cents/L` minus bulk tier | Pump is 5c/L dearer than an untiered delivery and 11-16c/L dearer than a tiered one; pump is instant, delivery is next morning. |
| Stockout delay | A dry machine pauses its order (Stage 5); the delivery takes one day.

Evidence matrix: Exposed pass, Reachable pass, Executed pass, Effective partial, Observable pass, Settled pass (prepaid -> inventory once), Repeatable pass.

Stage verdict: **partially functional** - the delivery settles once and is observable, but the delivered fuel cannot be drawn by `refuel` (FG-1).
