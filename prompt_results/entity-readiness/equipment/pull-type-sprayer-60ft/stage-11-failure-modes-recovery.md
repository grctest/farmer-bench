# Stage 11 - Failure modes and recovery

**Stage question:** For underpowered tractor, high wind/rain, untrafficable field, missing/unlabelled chemical, expired PHI/REI/plant-back, missing pollinator notification, overdue calibration, grounded/broken sprayer, failed cold start, rejected repair and failed auction: is each code specific and non-destructive; does `buildObservation` disclose the next tool; does a retry rebind without double-charging or double-spraying; does no rejected job create pest control, cash or a residue record?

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
| Label violation code | `src/farmbench/engine/application-constraints.ts#LABEL_VIOLATION_CODE` (19) | source-verified | Confirmed |
| Strict vs standard policy | `#sprayLabelPolicy` (189); `work-order-label-checks.ts` (270-333) | source-verified | Confirmed |
| Duplicate spray window | `#DUPLICATE_SPRAY` (1144), `#DUPLICATE_SPRAY_WINDOW_DAYS` (1146) | source-verified | Confirmed |
| Underpowered rejected | `src/farmbench/tools/registry-work-orders.ts` (2556-2600) | source-verified | Confirmed |
| Out-of-service refused | `src/farmbench/tools/registry/scheduler.ts` (738) | source-verified | Confirmed |
| Repair/auction failure paths | `machinery-repair.ts`; `#auctionMeetsReserve` | source-verified | Confirmed |

## Trace

Booking validation -> typed code, no chemical consumed. Activation -> capability/power. Completion -> only on success.

## Source-verified specifics and gaps

- Codes are specific and non-destructive (source-verified). A rejected job consumes no chemical and creates no efficacy record.
- No discrete failed-cold-start recovery path (shared).
