# Stage 08 - Winter lay-up and cold start

**Stage question:** Does lay-up charge 8,500 c and persist; does cold-start risk give 0.25; is exposure capped at 8%/night and 6 nights/year; does a failed start recover; can a spring calibration be skipped because the implement is laid up or frozen?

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
| Tool codes | `src/farmbench/tools/registry/machinery-logistics.ts#layUpToolEntry` (1391-1529) | source-verified | Confirmed |
| Cold-start 0.25 | `src/farmbench/engine/machinery.ts#coldStartFailureRisk` (1494-1500) | source-verified | Confirmed |
| 8%/night cap | `#machineColdExposureLossPct` (1525-1542) | source-verified | Confirmed |
| No 6-night cap | `machinery-system.ts#applyMachineColdExposure` (2534-2605) | source-verified | Gap |
| Laid-up/frozen calibration blocked | `machinery-logistics.ts` (165-204) | source-verified | Confirmed |

## Trace

Lay-up -> shed check -> 8,500 c -> `laidUp`. Freezing night -> exposure loss. Calibration -> gates.

## Source-verified specifics and gaps

- Lay-up and gates live; missing six-night cap and no discrete failed-restart recovery (shared Low/Medium).
