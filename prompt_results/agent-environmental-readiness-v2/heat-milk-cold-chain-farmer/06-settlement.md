# Stage 6 - Settlement

## What works (source-verified)

- Milk sales settle at engine-derived prices through the livestock-product sale path, with the outlet block applied once, and the processor/alternate outlet shares are consistent.
- Dumped milk is posted to `losses` with a balancing `livestock_sales` credit, so the loss hits cash/NAV exactly once per posting.
- The bulk-tank capacity is enforced in litres (`BULK_TANK_CAPACITY_L`), derived from unsold milk plus herd buckets.
- Grade, SCC discount and dump share all reach the realized price.

## Gaps for an agent

- The dumped-milk ledger entry and the night-emergency product loss (stage 3) are separate postings for one event, so the P&L can show a larger loss than the milk actually removed (High, same root as stage 3).
- The settlement readout does not reconcile the tank's dump share to the posted cents (Low).

## Verdict

**Functional but multiply booked** for the dump case.
