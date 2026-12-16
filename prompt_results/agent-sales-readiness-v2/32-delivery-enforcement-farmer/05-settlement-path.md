# Stage 5 — Settlement path

Question: does cash or a receivable post only at the delivered ticket, not at the offer?

## What works

- **source-verified** The DELIVERY_REQUIRED refusal returns the unchanged state (`state` is the pre-audit state) with no ledger write.
- **source-verified** The `scheduleHaul` branch returns `DELIVERY_SCHEDULED` with the booking state; no cash is posted for the grain.
- **source-verified** Cash posts only in the settlement branch, through `sellSpotLot` (spot) or the elevator ticket reconciliation (`settle_elevator`), with the lot consumed.
- **source-verified** The DEFERRED branch returns before settlement.

## What is broken

- **source-verified** The booking itself is free: no freight or handling is reserved or charged at booking, so the DELIVERY_SCHEDULED result shows no estimated cost even though the enforced path will charge freight, handling and queue cost at settlement.

Fix: include the estimated freight/handling/queue cost in the booking result so the agent can compare it with the direct (unenforced) sale.
