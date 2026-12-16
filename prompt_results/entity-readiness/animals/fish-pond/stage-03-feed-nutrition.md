# Stage 3 - Feed and nutrition

| Gate | Evidence | Class | Verdict |
|---|---|---|---|
| Exposed | stocking and feeding through the pond tools | source-verified | pass |
| Reachable | `stockFishPond` charges 200c/fingerling + 100c/fingerling feed | source-verified | pass |
| Executed | Feed cost is charged at stocking; growth to 1.5 lb over 120 days | source-verified (constants) | pass |
| Effective | Feed quality reaches harvest weight: `FISH_LB_PER_FINGERLING = 1.5`, `FISH_GROWTH_DAYS = 120` | source-verified | pass |
| Observable | Pond status shows growth/health | source-verified | pass |
| Settled | Charge once at stock time, reconciled with the ledger | source-verified | pass |

**Verdict.** Partial: the feed-to-weight link is a published constant rather than a dynamic ration, so over/underfeeding is not a distinct state (see findings FP-F3).
