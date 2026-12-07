# Stage 3 — Rate application

Do per-acre application rates produce non-negative integer quantities after
rounding?

## Evidence matrix

| Check | Result | Evidence |
| --- | --- | --- |
| Work-order acres may be fractional | Yes (by design) | `fractionalLabels` `invariants.ts:1506-1520,1522-1526` |
| Rate × acres reservation checked | Yes | `assertWorkOrders` `invariants.ts:929-955` |
| Fertilizer rate must be positive finite | Yes | `invariants.ts:895-903` |
| Reserved quantity bounded by inventory | Yes | `946-955` |
| Rounding at application seam | Not uniform | see F-SI-01 |

## Per-stage trace

- **Tool/schema:** fertilize/lime/spray work orders.
- **Registration/availability:** field-work tools.
- **Handler:** computes `acres × rateLbPerAcre`.
- **Engine mutation:** soil nutrient + inventory decrement.
- **Scheduler/Night caller:** completion settlement.
- **Persisted state/invariants:** reservation check plus the hub's inventory
  sweep.
- **Observation/alert:** field nutrient views.
- **Ledger/NAV:** fertilizer expense.
- **Source symbol:** `src/farmbench/engine/state/invariants.ts#assertWorkOrders`.
- **Evidence class:** source-verified.

## What works

Reservations are bounded by available inventory, and rates must be positive, so
over-application cannot reserve more than exists.

## What is broken or missing

Because acres is deliberately fractional, `acres × rate` is fractional; the
resulting inventory movement must be rounded explicitly. The rounding is not
enforced by a shared guard (F-SI-01).

## How to fix

See F-SI-01.
