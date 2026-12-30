# 07 — Evidence: default vs enforced comparison

## Question

Compare cash, receivables and standing across the two runs to prove the seam changes outcomes.

## Side-by-side (all `seed: '1'`, day 200, corn, 100 bu lot)

| Metric | Default run (`probe-default.out.json`) | Enforced run (`probe-enforced.out.json`) |
|---|---|---|
| `deliveryEnforcementEnabled(state)` | `true` | `true` |
| `state.elevator` seam | absent | `{ tickets: 0 }` |
| `sell_spot` (100 bu, no haul) | `OK` | `DELIVERY_REQUIRED` |
| `buyer` / `deliveredLotId` | `null` / `null` | `direct_csa` / `L-WO-001-ELEV` |
| Lot storage after | `grain_bin_hopper` | deposited as `L-WO-001-ELEV` at `elevator` |
| Cash delta from the sale | **+45,885c** | **+22,942c** (50 bu) + 23,000c (25 bu via `settle_elevator`) |
| Freight charged | 0 | −3,330c |
| Receivables | 0 (spot is cash-settled) | 0 (spot is cash-settled) |

The seam changes the outcome: without it, a spot sale pays cash while the grain never leaves the bin; with it, the same sale is refused until booked and hauled, and cash only lands at the delivered ticket.

## Standing evidence

`run/probe-miss.out.json` (enforced run, booked 100 bu to `elevator` on day 200, never hauled):

- `get_market_standing.counterpartyStanding` before: `{}` (default 70 in `applyDeliveryWindowMisses`)
- After the missed window: `{ "elevator": 64 }` — standing −6 (late 1 day → `-min(15, 5 + ceil(daysLate))`)
- Notice: `NOTICE-DELIVERY-MISSED-0-201-DELIVERY-1`, `penaltyCents: 800` (100 bu × 8c/bu)
- Booking removed from `state.scheduled` (charged once)

In the default run, no enforcement chain exists, so this standing path is never reached.

## Settlement mechanics proven

- `sell_spot` rejects before cash with `DELIVERY_REQUIRED` (cashBefore == cashAfter).
- `scheduleHaul: true` returns `DELIVERY_SCHEDULED` with a booking + proposed haul work order and no cash.
- `haul_load` posts freight and produces a receipt lot after 2 ticks.
- `sell_spot` on a delivered lot and `settle_elevator` on the receipt both post real ledger cash and report a buyer.
- `applyDeliveryWindowMisses` (live caller `createMarketSystem` night step, `market-system.ts:573`) posts the 8c/bu penalty and standing delta.

Evidence class: `runtime-probed` for all rows above.

