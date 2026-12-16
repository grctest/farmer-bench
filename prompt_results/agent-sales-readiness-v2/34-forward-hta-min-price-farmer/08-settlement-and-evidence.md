# Stage 8 — Settlement and evidence

Question: does a fixed-seed 365-day year show the value actually landing in cash, receivables, NAV or
buyer standing, or is the mechanic cosmetic?

## What works

- **source-verified** Each variant changes realized money within a season: the delivery settles inventory into cash (forward/deferred/min-price/HTA/basis) or receivables (deferred-pay), the min-price fee is charged at signing and the shortfall buyback creates a payable and a lien (`marketing-contracts.ts:623-650`, `:1070-1360`).
- **source-verified** A priced HTA locks a real price (`price_hta` tool → `priceHtaContract`), and a basis contract applies a bounded spread; the floor variant takes the better of floor and spot.
- **source-verified** Buyer standing changes: the delivery records a buyer sale, and a blacklisted buyer is refused.
- **committed-artifact** `lat.md/marketing-channels.md#Forward contracts and collections` documents the fee bands, clamps, shortfall and default semantics.

## What is missing for an evidence claim

- **source-verified** No runtime probe was run in this session; the variant cash deltas are traced through the shared settlement code, not executed.
- **source-verified** No paired lens isolates each variant in the lifecycle drivers.

Verdict: the four variants are live and economically distinct; the shortfall/default seams carry naming and reachability defects.
