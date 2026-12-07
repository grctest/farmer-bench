# Stage 08 — Winter lay-up and cold start

**Stage question:** Does lay-up charge 8,500¢ and persist, and do cold-start/exposure rules apply as claimed?

**Evidence base:** source-verified. No runtime probe.

## Gate verdicts

| Gate | Verdict | Evidence class |
|---|---|---|
| Exposed | Pass | source-verified |
| Reachable | Pass | source-verified |
| Executed | Pass | source-verified |
| Effective | Partial (N-A cold soak) | source-verified |
| Observable & recoverable | Pass | source-verified |
| Settled & durable | Pass | source-verified |
| Repeatable & economical | Pass | source-verified |

## Evidence matrix

| Claim | Location | Evidence class | Verdict |
|---|---|---|---|
| Lay-up 8,500¢ and state | `engine/machinery-system.ts:2318`, `:2404-2505` | source-verified | true |
| Explicit lay-up codes | `tools/registry/machinery-logistics.ts:1394` | source-verified | true |
| Cold start 0.25 | `engine/machinery.ts:1491-1500` | source-verified | true |
| Exposure 8%/night cap | `engine/machinery.ts:1525-1540` | source-verified | true |
| No hard 6-night cap | `engine/machinery-system.ts:2578-2586` | source-verified | discrepancy |
| Tankless implement exempt | `engine/machinery-system.ts:2555-2560` | source-verified | N-A |
| Frozen ground pauses till | `workWindowGateForOrder`; machinery frozen pause | source-verified | true |

## Trace

`lay_up_machine` -> shed check -> 8,500¢ -> `laidUp`/`layUpYearIndex` -> Night auto lay-up in freezing season -> cold exposure skips tankless implements -> activation blocked by `machineLaidUpForYear` -> `unlay_machine` reverses.

## Specifics and gaps

- Cold soak and cold start apply to the tractor, not the cultivator (FC-02).
- The six-night cap is not implemented as a hard cap (prompt drift).
