# Stage 7 — Low-price direct sale and margin — minimum-input flower farmer

Verdict: **Partially functional**. Evidence: **source-verified** / **committed-artifact**; runtime **not runtime-probed**. Audit control: seed 1 (not executed), `standard`, `standard` scenario, 365 days / 1460 ticks.

## Evidence matrix

| Gate | Public action | Exact source symbol | Current behavior | Evidence |
|---|---|---|---|---|
| Exposed | `sell_direct`, `sell_product` | `tools/registry/market-channels.ts#marketChannelsToolEntries` | `florist_direct` channel with 18% premium, `bunch` capacity | committed-artifact |
| Reachable | standing gate | `market-channels.ts:359` `buyerStandingBlock` | blacklisted buyer blocked — **now fixed (AUD-03)** | source-verified |
| Effective | caller-price rejection | `engine/market-sale-paths.ts#settledLotPriceCents`, `market-channels.ts:728` | state-derived price | source-verified |
| Effective | margin lever | `engine/direct-channels.ts#directPremiumPct`, `#directCapacityRemaining` | premium/capacity are catalog-driven | source-verified |
| Settled | one-time cash | `engine/ledger.ts#postLedgerEntry` | single posting | source-verified |

## Trace

- **Exposed / reachable:** a lower-grade lot can be offered to `florist_direct` at the catalog price.
- **Executed / effective:** caller prices ignored; standing/capacity enforced.
- **Settled:** one cash post.
- **Margin comparison:** a low-input vs high-input margin cannot be computed from source alone (no run, provisional price data).

## Gaps / now-fixed

- **Now-fixed AUD-03:** standing block is live in `sell_direct`.
- MI-06 (High): cull bunches have no outlet, truncating low-grade revenue.

## Verdict rationale

Sale mechanics are sound; the claimed margin advantage is not verifiable and the cull tail is unsellable.
