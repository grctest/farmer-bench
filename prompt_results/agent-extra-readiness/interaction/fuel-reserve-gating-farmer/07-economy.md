# 07 — Economy

**Stage goal:** careful bulk buying and reserve management lower real cost and
change throughput.

## What works

### Bulk buying lowers the real delivered price

`fuelDeliveryCostCents` (`fuel-pricing.ts:42`) applies one tier, no stacking:
`gross = litres × (quote + 15)`, then `gross × (1 − tier)`.
`probe-05` (seed 1, quote 120 c/L):

| Order | Cost | Effective c/L | Discount |
|---|---|---|---|
| 100 L | 13500 | 135.00 | 0% |
| 500 L | 66150 | 132.30 | 2% (1350 c) |
| 1000 L | 128250 | 128.25 | 5% (6750 c) |
| 1001 L | `TANK_CAPACITY` | — | (yard holds 1000 L + 1001 > 2000) |

Saving on a full 1000 L order vs 100 L-sized fills of the same volume:
`1000 × 135 − 128250 = 6750 c` (5%). The yard ceiling is enforced
(`machinery-logistics.ts:1354`), and `probe-05` shows 1000 L on hand + 1000 L
order = OK, + 1 L = `TANK_CAPACITY`.

### Pump is strictly dearer

`source: 'pump'` charges `quote + 20 c/L` (`probe-05`: 100 L = 14000 c,
140 c/L vs 128.25 c/L delivered at 1000 L). Buying in bulk and drawing from
the yard is genuinely cheaper.

### Reserve management changes throughput

- The pre-flight gate refuses an order when the projected first-session burn
  exceeds usable litres (`FUEL_RESERVE_INSUFFICIENT`, `probe-03`).
- A tank that covers one session but not the order runs to the 5 L floor and
  pauses at 77% progress (`probe-03`), costing a phase of throughput and an
  extra refuel cycle.
- Refuelling restores 100 L usable and the order resumes from 77% (`probe-06`:
  `activateAfterRefuelCode: OK`).
- Filling a 250 L tank is clamped from a 300 L request without overflow
  (`probe-05`: `litres: 250`); `refuel` is instant and costs no hours, so
  planning a fill before a pass is the cheap reservation strategy.

### Reserve management changes cash

`probe-06` shows the dry tick then refuel: the machine drops to 5 L
(`lowReserveCount: 1`, `FUEL_RESERVE_LOW` notice), then a 100 L yard draw posts
12000 c (`fuel_expense` / `inventory`) and lifts usable back to 100 L. Cash
moved only by the 500 c wear from the burn phase, confirming the draw reclasses
inventory rather than double-charging cash.

## What is broken or missing

- **F4 — no-till does not save actual diesel.** For on-board tank machines the
  tillage `fuelMultiplier` (`0.05` for no-till, `0.5` strip-till, `0.7` reduced)
  is applied only to the scheduler's accounting `burnLitres`
  (`scheduler/index.ts:2565-2589`), which `postWorkOrderCosts` ignores for the
  tank regime. So the "expensive tillage choice saves fuel" lever does not
  change litres drawn or money paid. See [03-burn.md](03-burn.md) and F4.
- **F2 — empty yard, `OK` refuel.** An agent that sees `OK` and assumes the
  tank was filled will waste a phase; see [02-quote-and-delivery.md](02-quote-and-delivery.md).
- The yard tank cannot be filled above 2000 L, and the opening stock is 1000 L,
  so a 1000 L bulk order is the largest single discounted purchase on day 1.
  That is published (`yardCapacityL: 2000`), not a defect.
- No "litres until empty / sessions remaining" readout (F5) makes the
  bulk-vs-runway trade-off a manual calculation.

## Fixes

- Share the tillage multiplier between the scheduler and the machinery tick
  (F4).
- Publish a simple projection (litres per pass / litres per acre) in the
  observation so the bulk-reserve trade-off can be planned (F5).
- Make `refuel` report `FUEL_DELIVERY_SCHEDULED` (or `pendingDeliveryLitres`)
  when the yard cannot fill the tank immediately (F2).

## Evidence

- `probes/probe-05-economy.seed1.out` — quote ladder, yard capacity, clamp,
  pump spread.
- `probes/probe-02-quote-delivery.seed1.out` — 100/500/1000 L ledger costs.
- `probes/probe-03-burn-reserve-gating.seed1.out` — pre-flight gate and
  mid-order dry pause throughput cost.
- `probes/probe-06-settlement-evidence.seed1.out` — cash/inventory movement.
