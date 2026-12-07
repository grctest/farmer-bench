# Stage 08 - Winter lay-up and cold start

**Stage question:** Does lay-up charge 8,500 c and persist; does cold-start risk give 0.25; is exposure capped 8%/night and 6 nights/year; does a failed start recover; is residual boom chemical/water handled by a real drain or cleanout?

## Gate verdicts

| Gate | Verdict | Evidence class |
|---|---|---|
| Exposed | Pass | source-verified |
| Reachable | Pass | source-verified |
| Executed | Pass | source-verified |
| Effective | Partial | source-verified |
| Observable & recoverable | Partial | source-verified |
| Settled & durable | Pass | source-verified |
| Repeatable & economical | Partial | source-verified |

## Evidence matrix

| Claim | Exact file:line or symbol | Class | Verdict |
|---|---|---|---|
| Lay-up 8,500 and state | `src/farmbench/engine/machinery-system.ts` (2318, 2404-2527) | source-verified | Confirmed |
| Sprayer lay-up records drain/segregation | same (2487-2495) | source-verified | Confirmed |
| Drain keyed to id substring | same (2450-2451, 2487) | source-verified | Gap |
| Cold-start 0.25 | `src/farmbench/engine/machinery.ts#coldStartFailureRisk` (1494-1500) | source-verified | Confirmed |
| 8%/night cap | `#machineColdExposureLossPct` (1525-1542) | source-verified | Confirmed |
| No 6-night cap | `machinery-system.ts#applyMachineColdExposure` (2534-2605) | source-verified | Gap |

## Trace

`lay_up_machine`/Night -> shed -> 8,500 c -> `laidUp` + `sprayerLayUp` if id includes `sprayer` -> `drainSprayerForLayUp` when residue exists.

## Source-verified specifics and gaps

- For `sprayer_pull_60ft` the id does include `sprayer`, so the drain currently fires; the mechanism is fragile because it depends on the id substring rather than a catalog capability (S60-02).
- No six-night ceiling and no discrete failed-restart recovery (shared).
