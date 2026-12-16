# Stage 1 - Orientation (market prices, bids, weight classes)

Verdict: **Fully functional** (source-only). Evidence class: **source-verified**; runtime not re-probed.

## Evidence matrix

| Gate | Result | Evidence |
|---|---|---|
| Exposed | pass | `manage_markets` is one entry in `src/farmbench/tools/registry/market-rhythm.ts#marketRhythmToolEntries`, domain `markets`, phase `M/A/E`; `get_market_prices` is in `src/farmbench/tools/registry/observe.ts#observeToolEntries`. |
| Reachable | pass | No opening-state prerequisite; `action=calendar|bid|weight` all handled in the same `invoke`. |
| Executed | pass | `bid` reads `src/farmbench/engine/market-rhythm.ts#cashBidCents`; `weight` reads `src/farmbench/engine/market-rhythm.ts#weightClassAdvice`. Both are read-only and return `state` unchanged. |
| Effective | pass | Prices come from persisted `state.market.pricesCents`; an unknown crop returns `UNKNOWN_CROP` with the available crop list rather than a fabricated price. |
| Observable / recoverable | pass | `calendar` publishes `MARKET_REPORTS` plus alert ids; `bid` with a lot id validates the lot and the bushel-only block. |
| Settled / durable | n/a | Read-only; nothing posts. |
| Repeatable / economical | pass | Deterministic seeded noise via the `markets` stream; no cash cost. |

## Trace

- Public tool/action: `manage_markets {action: 'enable'|'calendar'|'bid'|'weight', crop?, lotId?, species?, herdId?}`; `get_market_prices` (read-only).
- Registration/availability: `src/farmbench/tools/registry/market-rhythm.ts#marketRhythmToolEntries` (order 114.0); no `availableToolsForState` restriction.
- Handler: same module `invoke` switch.
- Engine reads: `src/farmbench/engine/market-rhythm.ts#cashBidCents`, `#weightClassAdvice`, `#marketRhythmAlerts`, `#MARKET_REPORTS`, `#WEIGHT_CLASSES`.
- Night caller: none for reads; `#advanceMarketRhythmNight` belongs to stage 5.
- Persisted state: none written by reads.
- Observation/alert: `marketRhythmAlerts(state).map(a => a.id)` in the `calendar` payload.
- Ledger/NAV: none.
- Exact symbols: `marketRhythmToolEntries`, `cashBidCents`, `weightClassAdvice`, `MARKET_REPORTS`, `WEIGHT_CLASSES`.

## Notes

The noisy bid is explicitly labeled `bidBasis: 'market-close'`, so the agent knows it is a noisy estimate, not a tradable quote. No defect found in this stage.
