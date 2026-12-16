# Stage 8 — Settlement and evidence

Question: does a fixed-seed 365-day year show the value actually landing in cash, receivables, NAV or
buyer standing, or is the mechanic cosmetic?

## What works

- **source-verified** Freight, handling, drying, queue idle cost and grade dockage are posted to cash at the elevator settlement (`logistics.ts:1915-1975`), so the queue and slot mechanics change realized money inside a year.
- **source-verified** Missed delivery windows post a realized loss and reduce buyer standing on the Night path (`market-system.ts:1016-1075`), and that standing changes the next sale's price and penalty.
- **committed-artifact** `lat.md/marketing-channels.md#Elevator and freight` documents the per-destination receiving keys and the advisory-vs-live split of the haul helpers.

## What is missing for an evidence claim

- **source-verified** No runtime probe was run in this session; the claims rest on code tracing.
- **source-verified** No paired lens isolates "booked haul" vs "unbooked haul" in the lifecycle drivers.

Verdict: real money and real standing, but the "queue" is a computed wait/cost rather than a persisted queue.
