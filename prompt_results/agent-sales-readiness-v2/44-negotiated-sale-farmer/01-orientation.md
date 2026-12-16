# Stage 1 — Orientation

Question: do observation and reputation reads expose the counterparty profile while hiding the
reservation price?

## What works

- **source-verified** `get_negotiation_status` reports sessions, offers and agreed prices while stating that reservation prices stay hidden (`src/farmbench/tools/registry/advanced-systems.ts:174-200`).
- **source-verified** `publicNegotiationSessions` redacts hidden reservation prices before any session reaches the agent (`src/farmbench/tools/registry/advanced-systems-negotiation.ts:1-40`).
- **source-verified** The counterparty profile comes from the catalog (`context.catalog.negotiation.profiles` by counterparty kind), and the relationship score is read from persisted standing.
- **source-verified** The session exposes `maxRounds`, expiry, status and the offer history.

## What is missing for an agent

- **source-verified** The readout does not publish the fair-price base or the current counteroffer's distance to the reservation; the agent only sees its own offers and counterparty counters.
- **source-verified** The relationship factor band (0.5..1.5) is a published constant but not shown per counterparty.

Fix: expose the fair-price base, relationship score and the round's concession progress in the status readout.
