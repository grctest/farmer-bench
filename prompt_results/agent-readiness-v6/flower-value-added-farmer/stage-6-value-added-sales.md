# Stage 6 — Value-added sales — flower value-added farmer

Verdict: **Partially functional**. Evidence: **source-verified**; runtime **not runtime-probed**. Audit control: seed 1 (not executed), `standard`, `standard` scenario, 365 days / 1460 ticks.

## Evidence matrix

| Gate | Public action | Exact source symbol | Current behavior | Evidence |
|---|---|---|---|---|
| Exposed | `sell_direct`, `sell_product` | `tools/registry/market-channels.ts#marketChannelsToolEntries`, `tools/registry/markets.ts#marketsToolEntries` | accepts `processed_*` finished goods | source-verified |
| Effective | sale gate | `engine/value-added-processing.ts#finishedGoodSaleGate`, `#finishedGoodPriceCentsPerKg` | spoiled/untraceable goods rejected; price from state | source-verified |
| Effective | food safety | `engine/food-safety.ts#finishedGoodSaleBlock`, `#traceabilityComplete` | untraceable lot blocked | source-verified |
| Reachable | standing gate | `market-channels.ts:359` `buyerStandingBlock` | blacklisted buyer blocked — **now fixed (AUD-03)** | source-verified |

## Trace

- **Exposed / reachable:** finished goods can be offered through direct/product outlets.
- **Executed / effective:** caller prices ignored; spoiled/untraceable goods blocked at every outlet.
- **Settled:** one-time cash post.
- **Repeatable:** no runtime replay.

## Gaps / now-fixed

- **Now-fixed AUD-03:** standing block live in `sell_direct`.
- VA-06 (Medium): finished-good price not catalog-backed.

## Verdict rationale

Sale gates are sound; partial for the price-authority gap and unprobed runtime.
