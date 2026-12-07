# Stage 11 - Failure modes and recovery

**Stage question:** For full tank, cooler failure, milk above 4 C, 9 C dump, missed pickup, grounded/broken cooler, failed cold start, rejected repair and failed auction: is each rejection code specific and non-destructive; does `buildObservation` disclose the next tool; does a retry rebind without double-posting; does no failed cooling leave milk saleable at full price?

## Gate verdicts

| Gate | Verdict | Evidence class |
|---|---|---|
| Exposed | Pass | source-verified |
| Reachable | Pass | source-verified |
| Executed | Pass | source-verified |
| Effective | Pass | source-verified |
| Observable & recoverable | Partial | source-verified |
| Settled & durable | Pass | source-verified |
| Repeatable & economical | Partial | source-verified |

## Evidence matrix

| Claim | Exact file:line or symbol | Class | Verdict |
|---|---|---|---|
| `TANK_FULL` with enabling tool | `src/farmbench/tools/livestock/registry-livestock.ts` lines 1557-1570 | source-verified | Confirmed |
| `COOLER_UNAVAILABLE` bind rejection | `src/farmbench/tools/registry/animal-care.ts` lines 1987-1998 | source-verified | Confirmed |
| `COOLER_FAILURE` / `WARM_TANK` notices | `src/farmbench/engine/dairy-operations.ts#tankDumpNotice` (lines 557-576) | source-verified | Confirmed |
| Repair rejections non-destructive | `src/farmbench/tools/registry/machinery-repair.ts` (e.g. lines 89-98, 283-285) | source-verified | Confirmed |
| Auction reserve failure and relist | `src/farmbench/engine/machinery.ts#auctionMeetsReserve` (lines 1881-1895); `machinery-auction.ts` | source-verified | Confirmed |
| Warm milk cannot sell at full price | `src/farmbench/tools/livestock/registry-livestock-sales.ts` lines 1122-1152 | source-verified | Confirmed |
| Headroom not disclosed in primary observation | `src/farmbench/engine/observe.ts#buildObservation` | source-verified | Gap |

## Trace

Each failure returns a typed code from its handler before any state write, with an `enablingTool` where the agent needs one. Warm/failed tank is not a rejection but a state consequence that reduces sale value and books loss. Auction failure charges the relist fee and leaves the asset in place.

## Source-verified specifics and gaps

- Rejection codes are specific and non-destructive (source-verified).
- The primary observation does not disclose tank headroom, so the agent must call `get_dairy_status` before a pickup decision (BT-02). This is agent friction, not a correctness bug.
- There is no discrete "failed cold start" recovery path (see stage 08).
