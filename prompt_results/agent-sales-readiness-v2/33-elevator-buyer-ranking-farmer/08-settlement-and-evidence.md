# Stage 8 — Settlement and evidence

Question: does a fixed-seed 365-day year show the value actually landing in cash, receivables, NAV or
buyer standing, or is the mechanic cosmetic?

## What works

- **source-verified** The ranking changes which buyer receives the grain and therefore the realized price, drying, freight and queue cost posted to cash (`logistics.ts:1560-1600`, `:1915-1975`). It also changes buyer standing through `recordBuyerSale` for the chosen destination.
- **source-verified** Rival occupancy changes the queue cost of the chosen buyer within the season.
- **committed-artifact** `lat.md/marketing-channels.md#Elevator and freight` documents the per-destination receiving keys and the ranking read paths.

## What is missing for an evidence claim

- **source-verified** No runtime probe was run in this session; the ranking's cash effect is traced through shared inputs, not observed.
- **source-verified** No paired lens isolates "ranked" vs "fixed destination" in the lifecycle drivers.

Verdict: the ranking is live and economically real; competition is queue-only.
