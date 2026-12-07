# Stage 3 - Receivable recognition

Question: does the sale book a state-derived receivable net of the live fee once, rather than
booking gross and deducting later?

## Evidence matrix

| Item | Surface | Source symbol | Evidence |
| --- | --- | --- | --- |
| Delivery settlement | `settleDueForwardContracts` | `sellSpotLot(..., 'receivables', ...)` for `deferred_pay` | `src/farmbench/engine/marketing-contracts.ts:1233` |
| Receivable accumulation | same | `receivableCents += sale.revenueCents` | `src/farmbench/engine/marketing-contracts.ts:1256` |
| Persist on contract | same | `...(deferred_pay ? { receivableCents } : {})` | `src/farmbench/engine/marketing-contracts.ts:1432` |
| Ledger entry | `sellSpotLot` | debits `receivables`, credits `crop_sales` | `src/farmbench/engine/markets.ts:964` |
| Fee deduction | none | no fee is subtracted at booking | `src/farmbench/engine/markets.ts:964` |

## What works

- The receivable is state-derived from the actual settled lot revenue (contract price adjusted by
  standing and grade), posted once to `receivables`, and stored on the contract. A caller cannot
  set it.
- Scale shrink and drying fees are already applied to the revenue before it is booked.

## What is broken or missing

- **The receivable is booked gross.** No storage fee is deducted at booking (the helper is dead),
  so the agent carries the full amount and the fee is never recovered later.
- Because the fee is absent from both booking and collection, there is no double-deduction risk -
  but also no fee revenue.

## Fixes

- Compute the fee from the persisted term at delivery and book `receivableCents = revenue - fee`,
  with the fee posted to `marketing` in the same balanced entry (or persist it separately and
  deduct at collection).
- Add a regression: receivable equals revenue minus the published fee, and the sum of cash plus
  fee equals revenue.
