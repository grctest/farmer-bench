# Stage 8 — Settlement and evidence

Question: does a fixed-seed 365-day year show the value actually landing in cash, receivables, NAV or
buyer standing, or is the mechanic cosmetic?

## What works

- **source-verified** A spot sale in a seeded season posts real cash and consumes a real lot, so NAV changes through the ledger; the sale also updates buyer standing via `recordBuyerSale` (`markets-tool-sell-spot.ts:771-775`).
- **source-verified** The path is the ordinary one used by leases, contracts, community and logistics callers, not a special-case stub.
- **committed-artifact** `lat.md/events-markets.md#Markets and prices` documents `sell_spot` as the lot-id settlement path and `lat.md/marketing-channels.md#Unit-aware crop sale routing` documents the unit gate.

## What is missing for an evidence claim

- **source-verified** No runtime probe was run in this session, so the exact seeded cash delta is established by source tracing only.
- **source-verified** There is no paired counterfactual lens for the spot-sale fee/friction in the lifecycle drivers.

Verdict: the mechanic is real, not cosmetic; anti-mint holds by construction of `sellSpotLot` and the ledger.
