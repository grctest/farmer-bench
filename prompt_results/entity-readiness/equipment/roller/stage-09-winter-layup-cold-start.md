# Stage 09 — Winter lay-up and cold start

**Stage question:** Does `applyMachineLayUp` charge 8500¢ and change stored state so the roller cannot be hitched mid-winter without an activation path, is exposure capped at 8%/night and 6 nights/year, and is a lay-up reversal / cold-start retry a real non-destructive transition?

**Evidence base:** source-verified. No runtime probe.

## Gate verdicts

| Gate | Verdict | Evidence class |
|---|---|---|
| Exposed | Pass | source-verified |
| Reachable | Pass | source-verified |
| Executed | Pass | source-verified |
| Effective | Partial (cold soak applies via water-freeze risk; cold start N-A) | source-verified |
| Observable & recoverable | Pass | source-verified |
| Settled & durable | Pass | source-verified |
| Repeatable & economical | Pass | source-verified |

## Evidence matrix

| Claim | Location | Evidence class | Verdict |
|---|---|---|---|
| Lay-up 8,500¢ and ledger line | `engine/machinery-system.ts:2318`, `:2404-2505` | source-verified | true |
| Explicit lay-up codes | `tools/registry/machinery-logistics.ts:1394` | source-verified | true |
| Laid-up blocks activation, `unlay_machine` reverses | `registry-work-order-activation.ts:1351-1360` | source-verified | true |
| Exposure 8%/night cap | `engine/machinery.ts:1525-1540` | source-verified | true |
| No hard 6-night cap | `engine/machinery-system.ts:2578-2586` | source-verified | discrepancy |
| Tankless implement NOT exempt when `winterExposureEligible` is true (it is set at `scenario.ts:600` / `machinery.ts:1158`); cold soak then uses `sprayerWaterFreezeRisk` | `engine/machinery-system.ts:2555-2573` | source-verified | Gap (RL-02 corrected) |
| Cold-start risk 0.25 | `engine/machinery.ts:1491-1500` | source-verified | true (inapplicable: no fuel tank) |

## Trace

`lay_up_machine` -> shed check -> 8,500¢ -> `laidUp`/`layUpYearIndex` -> activation blocked -> `unlay_machine` -> Night auto lay-up in freezing season -> cold exposure (water-freeze branch for tankless implements).

## Specifics and gaps

- Cold soak applies to the roller too through the tankless water-freeze branch (RL-02 corrected); only cold start is N-A because there is no fuel tank.
- The six-night cap is not a hard cap (RL-03).
- The Night pass lays up and charges idle machines automatically, without a `lay_up_machine` request (NEW-01).
