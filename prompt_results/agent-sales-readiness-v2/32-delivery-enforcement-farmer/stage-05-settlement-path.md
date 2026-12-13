# Stage 5 - Settlement path

**Question:** does cash or a receivable post only at the delivered ticket, not at the offer?

## What works (source-verified)

- Read-only offer tools (`get_elevator_matrix`, `quote_elevator_inspection`) post nothing; `schedule_delivery` only writes scheduled state and the arena reservation (`src/farmbench/tools/registry/logistics.ts:1388-1407`).
- In the enforced `sell_spot` path with `scheduleHaul`, the call returns `DELIVERY_SCHEDULED` from the booking helper instead of selling (`src/farmbench/tools/registry/markets-tool-sell-spot.ts:361-380`), so no sale cash posts at the offer.
- `haul_load` charges freight before the ticket (`logistics.ts:1238-1254`) - a cost, not proceeds.
- `settle_elevator` posts sale proceeds to cash through `sellSpotLot` (`logistics.ts:1904-1966`), and the ticket net is reconciled against that cash delta (`:1988-2007`).
- `sell_spot` settles to cash (`settlementAccount: 'cash'`, `markets-tool-sell-spot.ts:750-779`); no receivable is created on this lens. Deferred-payment receivables live on other contract paths (`src/farmbench/engine/marketing-contracts.ts`).

## What is broken or missing for an agent

### M32-01 - A delivered lot settles through two different paths

`settle_elevator` is not the only settlement path when enforcement is on: `sell_spot` sells any lot already in elevator storage directly (`markets-tool-sell-spot.ts:338-341`, `:750-779`; test `tests/unit/engine/physical-delivery-hauling.test.ts:83-104`, read not run). The two paths differ in evidence and mechanics:

| | `settle_elevator` | `sell_spot` on a delivered lot |
| --- | --- | --- |
| Receiving inspection reveal | yes (`logistics.ts:1728-1750`) | no |
| Bin-mixing grade step | yes (`:1679-1739`) | no |
| Persisted settlement receipt / replay guard | yes (`:1443-1473`, `:2008-2015`) | no |
| Ticket reconciliation | yes (`:1988-2007`) | no |
| Drying/shrink/moisture-severe gate | yes | yes (`markets-tool-sell-spot.ts:480-580`) |

**Why it matters:** an agent can avoid the inspection and bin-mixing downgrades by selling the delivered lot through `sell_spot`, and the "delivered ticket" evidence the prompt asks for is not the only outcome of a delivered sale.

**Fix:** route delivered-lot spot sales through the elevator settlement (or share the reveal, mixing, receipt and reconciliation helpers), or explicitly document the two paths and their different economics.

### H32-01 / M32-02 consequences

- In the default opening run the sale settles cash immediately with no booking or haul (see [stage-02-flag-source.md](stage-02-flag-source.md)).
- The `scheduleHaul` route books a haul without freight (see [stage-04-booking-dependency.md](stage-04-booking-dependency.md)).

## Evidence

- Source symbols: `settle_elevator`, `sell_spot`, `sellSpotLot`.
- Live-caller chain: `sell_spot` (`markets-tool-sell-spot.ts:750`) -> `sellSpotLot` -> cash post; `settle_elevator` (`logistics.ts:1904`) -> `sellSpotLot` -> reconciliation (`:1991`).
- No dispatcher probe was run.
