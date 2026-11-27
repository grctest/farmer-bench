# Stage 4 — Scheduling, capacity and fatigue

**Stage verdict: Partially functional.** Standing duties, daily shift cap and Night rest are real; one operator cannot drive two machines in a tick via binding; over-capacity can route to contractor.

## Gate results

| Gate | Result | Basis |
|---|---|---|
| Exposed | PASS | duty tools |
| Reachable | PASS | availability |
| Executed | PASS | binding |
| Effective | PARTIAL | conditional recovery |
| Observable and recoverable | PASS | alerts |
| Settled and durable | PASS | persist |
| Repeatable and economical | PASS | repeatable |

## Evidence matrix

| Material claim | Source symbol (file:line) | Evidence class |
|---|---|---|
| `setStandingDuty` | `engine/workforce.ts:296` | source-verified |
| `workerWithinDailyShiftCap` | `engine/labor.ts:323` | source-verified |
| night recovery | `engine/labor-system.ts:1015` | source-verified |
| contractor fallback | `engine/coop-system.ts` | source-verified |

## Full trace

- **Handler.** Multi-stop day bounded by absolute-day seam. _[source-verified]_

## Consequence

Recovery caveat MO-02; contractor fallback stage 12.
