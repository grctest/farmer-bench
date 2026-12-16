# Stage 4 - Shared contention

| Gate | Evidence | Class | Verdict |
|---|---|---|---|
| Exposed | `shareArenaCapacity`; `competitorQueueBuForDay` | source-verified | pass |
| Reachable | `get_competitors` calls it | source-verified | pass |
| Executed | NPC-booked units removed from bookable capacity | source-verified | pass |
| Effective | 55% contractor share is the largest pressure | source-verified (shape) / not re-probed (magnitude) | partial |
| Observable | Per-owner rows and enabling alternative | source-verified | partial |
| Settled | Bounded by arena state and pool size | source-verified | pass |

**Verdict.** Partial: scarcity is real at source; the "visible enabling alternative" was not re-probed.
