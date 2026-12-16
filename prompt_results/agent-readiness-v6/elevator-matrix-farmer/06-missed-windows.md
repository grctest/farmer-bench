# Stage 6 - Missed windows

Config: seed 1 (no run), `realism_v1`, `standard`, 365 days.

## Gates

| Gate | Result |
|---|---|
| Exposed | Pass - Night path in `createMarketSystem` |
| Reachable | Pass - a missed window is state-derived |
| Executed | Pass (source) - Night pass applies misses |
| Effective | Pass (source) - penalty and standing |
| Observable/recoverable | Pass - `DELIVERY_DEFERRED` etc. |
| Settled/durable | Pass (source) - once per missed item |
| Repeatable/economical | Not established |

## Evidence matrix

| Claim | Source symbol | Class |
|---|---|---|
| Misses are applied at Night | `src/farmbench/engine/market-system.ts#applyDeliveryWindowMisses` | SV |
| Penalty is priced per bushel | `#deliveryMissPenaltyCents` | SV |
| Direct standing deltas are published | `src/farmbench/engine/direct-channels.ts#deliveryWindowStandingDelta`, `#directStandingDelta`, `#clampStanding` | SV |
| Deferred deliveries return an actionable code | `src/farmbench/tools/registry/logistics.ts:1624` (`DELIVERY_DEFERRED`) | SV |

## Trace

- Tool: none (Night).
- Availability: missed window persisted.
- Handler mutation: penalty cash/receivable, standing.
- Night: market system.
- Persisted state: missed markers (`delivery_miss:<channelId>`).
- Observation: notice with enabling tool.
- Ledger/NAV: penalty post.
- Rejection/recovery: next window, or hauled later.

## Notes

`directDeliveryOutcome` derives lateness from the persisted marker, so a caller flag cannot manufacture an on-time delivery.
