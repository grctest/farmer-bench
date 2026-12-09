# The input bulk-buyer farmer

## Verdict
Playable with manual fallback: Manual exposes the input market, bulk ordering and yard/machine refuelling, but Guided cannot refuel at all and has no market or shock surface, which is the persona's whole edge.

## Player loop
1. Watch macro price signals, quotes, stock, tank reserves, incoming deliveries and shock warnings.
2. Buy fuel, fertilizer and chemicals in bulk when prices dip, within stock and yard-tank caps.
3. Keep the yard tank above the reserve floor and deliver fuel to machines when it beats a stockout.
4. Ride out price shocks and strikes on held inventory, avoiding duplicate deliveries.
5. Consume inputs through field work, finish the season and compare bulk, just-in-time and overbought outcomes through cash, inventory and NAV.

## Required actions
- Orientation: `get_input_market`, `get_supply_shocks`, `get_machinery_status`, `get_inventory`, `get_observation`.
- Buying: `order_input` (fertilizer, chemicals, diesel), `refuel` (with and without `machineId`; `source=yard|pump`, `grade=summer|winter`).
- Cash interplay: `get_upcoming_obligations`, `get_finance`, `get_balance_sheet`.
- Consumption and settlement: `start_work_order`, `harvest_field`, `sell_product`, `end_phase`/`advance_one_day`.

## UX coverage
| Action | Guided Farm | Manual | AI | Gap |
|---|---|---|---|---|
| Read input market | Missing | Yes (read-only) | Job only | No quote/stock/discount card |
| Read supply shocks | Missing | Yes (read-only) | Job only | No shock warning where buying happens |
| Order inputs | Yes (`order_input`) | Yes | Job only | No bulk-tier or delivery ETA preview |
| Refuel yard tank | Missing | Yes (`refuel` without machine) | Job only | The key buying action is absent from Guided |
| Refuel machine | Missing | Yes, machine picker | Job only | No tank gauge or reserve-floor warning |
| Machinery status | Missing | Yes | Job only | No fuel gauge in Guided HUD |
| Inventory | Yes | Yes | Job only | No value/carrying-cost view |
| Time advance | Yes | Yes | n/a | No delivery-day prompt |

## Critical gaps
1. **Guided cannot refuel.** `action-catalog.ts:41` has no `refuel` entry, so the yard-tank and machine-tank strategy cannot be executed from the friendly mode.
2. **No macro or shock surface.** Quotes, bulk discounts, stock caps and shocks are only raw Inbox text.
3. **No tank gauge.** Yard reserve, capacity and machine fuel levels are not visible before a purchase or a field operation.
4. **Ordering lacks economics.** The order form shows no unit price, bulk tier, prepaid total or delivery ETA; the `product` key is free text while `product_id` is the only picker.
5. **No seed control.** The fixed-seed comparison of bulk versus just-in-time cannot be configured from the session form.

## Recommended UX
1. Add Guided chores **Refuel yard tank** and **Refuel machine**, with litres, grade, source, unit price and bulk-tier savings shown before confirming.
2. Add a **Fuel** gauge to the HUD: yard litres/capacity, reserve floor, and per-machine tanks.
3. Add an **Input market** card with quotes, macro direction, stock, bulk tiers, incoming deliveries and active shocks.
4. Add a **Delivery** line to the plan/history: due day, prepaid total and payable-wall impact.
5. Bind the product picker to the handler-read key and show the prepaid total in the order form.
6. Add seed input to the session forms.

## Priority
P1: refuel in Guided plus tank gauge. P2: input-market and shock card. P2: order economics preview. P3: delivery/payable linkage and seed input.

## Acceptance script
1. Start a farm and confirm no refuel chore exists (current) or open Refuel yard tank after the fix.
2. Enter 1,000 L summer diesel; the dialog shows unit price, bulk discount and total before confirming.
3. Confirm; the Fuel gauge rises and cash falls by the shown total.
4. Refuel a machine; its tank gauge rises.
5. Read the input market and confirm a shock raises the displayed quote.
6. Place a fertilizer order and confirm the ETA and prepaid total are visible.
7. Repeat on seed 1 and confirm identical prices and fills.

## Core dependencies (out of scope)
- IB-03: `chemical_dealer`/`fuel_terminal` publish empty `bulk_discounts`.
- IB-04: the energy beta never receives `energyMovePct`.
- IB-05: `input_delivery` is absent from `PAYABLE_SCHEDULED_KINDS`.
- `order_input` and `refuel` exist in core; no invented `buy_fuel` tool is needed.
