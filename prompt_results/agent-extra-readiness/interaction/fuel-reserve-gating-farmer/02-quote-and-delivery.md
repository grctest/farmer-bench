# Stage 2 — Quote and delivery

Persona step: confirm `fuelDeliveryCostCents` prices a `refuel` order, posts cost and lands fuel on the right day/tank.

## Source-verified

`refuel` (`src/farmbench/tools/registry/machinery-logistics.ts:487`) has two paths:
- **pump** (586–659): `costCents = fill * (dieselCentsPerL + ELEVATOR_PUMP_PREMIUM_CENTS_PER_L)`, posts `fuel_expense`/`cash`, fills the machine tank via `refuelTank` (622–627), no delivery;
- **yard** (661–805): draws yard diesel FIFO via `consumeDiesel`/`consumeInventoryQuantity`, prices any shortfall with `fuelDeliveryCostCents(shortfall, dieselCentsPerL)` (683), posts `fuel_expense`/`inventory` for consumed stock (724–740), and calls `scheduleFuelDelivery` (762–769).

`scheduleFuelDelivery` (888–967) uses `fuelDeliveryCostCents` (910), posts `prepaid_expenses`/`cash` immediately (920–932), and schedules a `fuel_delivery` item for `nextMorning` (905–908, 941–955). `engine/machinery-system.ts#deliverDueFuel:844-918` lands the diesel lot on the due morning with `inventory`/`prepaid_expenses` postings and a `FUEL_DELIVERED` notice.

## Runtime probe (seed 1)

Synthetic drawdown of `utility_tractor_75` tank to 10 L, then `refuel({machineId, litres:100, source:'pump'})` → `OK`, `litres:60`, `costCents:8400` (140¢/L = 120 base + 20 pump premium), `fuelTankL:70`, `usableL:65`, `ledgerPostingId:'POST-000002'`. Cash went 10,000,000 → 9,991,600; last ledger entries `fuel_expense debit 8400, cash credit 8400`. Implements correctly refuse with `POWER_UNIT_REQUIRED` + `enablingTool:'refuel'`.

## What works / what is broken

- **Works**: real cost posting, real tank fill, correct next-morning delivery mechanics, correct refusal of tankless implements.
- **Broken**: `fuelDeliveryCostCents` is **not** the pump-path price authority; it is used only for yard shortfall/delivery. A bulk-discount quote (1000 L → 5%) applies to delivered fuel but not pump fuel.
- **Fix**: route the pump path through `fuelDeliveryCostCents(fill, dieselCentsPerL)` and add the published `ELEVATOR_PUMP_PREMIUM_CENTS_PER_L` as a clearly labelled fee (or drop it) so a single quote helper governs both paths and the ledger matches the quote for the agent.
