# Stage 11 - Failure modes and recovery

**Stage question:** For T2 denial, underpowered tractor, untrafficable/frozen field, empty seed, overdue calibration, grounded/broken planter, mid-window downtime, failed cold start, rejected repair and failed auction: is each code specific and non-destructive; does `buildObservation` disclose the next tool; does a retry rebind without double-charging or double-planting; does no rejected order create a stand or cash?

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
| T2 denial code | `src/farmbench/tools/registry/machinery.ts` (842-848) | source-verified | Confirmed |
| Underpowered rejected | `src/farmbench/tools/registry-work-orders.ts` (2556-2600) | source-verified | Confirmed |
| Out-of-service refused | `src/farmbench/tools/registry/scheduler.ts` (738) | source-verified | Confirmed |
| Calibration gates | `src/farmbench/tools/registry/machinery-logistics.ts` (165-204) | source-verified | Confirmed |
| Repair/auction failure paths | `machinery-repair.ts`; `src/farmbench/engine/machinery.ts#auctionMeetsReserve` | source-verified | Confirmed |

## Trace

Each failure returns a typed code before mutation; capability/power failures cite `configure_machine`.

## Source-verified specifics and gaps

- Codes are specific and non-destructive (source-verified). Mid-window downtime is a scheduler pause, not a crash; unplanted acres remain unplanted (correct).
