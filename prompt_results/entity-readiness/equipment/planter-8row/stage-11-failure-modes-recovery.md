# Stage 11 - Failure modes and recovery

**Stage question:** For underpowered tractor, untrafficable/frozen field, empty seed, overdue calibration, grounded/broken planter, failed cold start, rejected repair and failed auction: is each code specific and non-destructive; does `buildObservation` disclose the next tool; does a retry rebind without double-charging/planting; does no rejected order create a stand or cash?

## Gate verdicts

| Gate | Verdict | Evidence class |
|---|---|---|
| Exposed | Pass | source-verified |
| Reachable | Pass | source-verified |
| Executed | Pass | source-verified |
| Effective | Pass | source-verified |
| Observable & recoverable | Pass | source-verified |
| Settled & durable | Pass | source-verified |
| Repeatable & economical | Partial | source-verified |

## Evidence matrix

| Claim | Exact file:line or symbol | Class | Verdict |
|---|---|---|---|
| Underpowered rejected with configure tool | `src/farmbench/tools/registry-work-orders.ts` lines 2556-2600 | source-verified | Confirmed |
| Frozen/laid-up calibration rejected | `src/farmbench/tools/registry/machinery-logistics.ts` lines 165-204 | source-verified | Confirmed |
| Out-of-service refused | `src/farmbench/tools/registry/scheduler.ts` line 738 | source-verified | Confirmed |
| Repair rejections non-destructive | `src/farmbench/tools/registry/machinery-repair.ts` early returns | source-verified | Confirmed |
| Auction reserve failure | `src/farmbench/engine/machinery.ts#auctionMeetsReserve` (1881-1895) | source-verified | Confirmed |
| Rejected order removed / no stand minted | `registry-work-orders.ts` lines 2564-2600 (CROP_SCOPE refusal drops proposal) | source-verified | Confirmed |

## Trace

Each failure returns a typed code before mutation; capability/power failures cite `configure_machine`; capacity failures stay queued.

## Source-verified specifics and gaps

- Codes are specific and non-destructive (source-verified).
- There is no discrete failed-cold-start recovery path (shared, see stage 08).
