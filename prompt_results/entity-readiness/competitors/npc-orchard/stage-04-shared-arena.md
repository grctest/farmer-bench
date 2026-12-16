# Stage 4 - Shared arena

| Gate | Evidence | Class | Verdict |
|---|---|---|---|
| Exposed | `shareArenaCapacity` in `runner/competitors.ts`; `competitorQueueBuForDay` in `logistics.ts` | source-verified | pass |
| Reachable | `get_competitors` calls `shareArenaCapacity` | source-verified | pass |
| Executed | NPC-booked units are summed per day and removed from bookable capacity | source-verified | pass |
| Effective | Orchard's 20% contractor share applies real scarcity | source-verified (shape) / not re-probed (magnitude) | partial |
| Observable | Capacity rows with owning competitor | source-verified | pass |
| Settled | Per-owner booked units, no double count | source-verified | pass |

**Verdict.** Partial: the capacity math is live but the realized scarcity magnitude was not re-probed.
