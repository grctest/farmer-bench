# Stage 4 - Shared contention

| Gate | Evidence | Class | Verdict |
|---|---|---|---|
| Exposed | `shareArenaCapacity`, `clearSharedMarket` | source-verified | pass |
| Reachable | `get_competitors` calls both | source-verified | pass |
| Executed | Its booked units count in `competitorQueueBuForDay` | source-verified | pass |
| Effective | 10% contractor share is small but nonzero | source-verified (shape) / not re-probed (magnitude) | partial |
| Observable | Per-owner capacity row | source-verified | pass |
| Settled | Bounded by arena state | source-verified | pass |

**Verdict.** Partial.
