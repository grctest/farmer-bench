# Stage 08 - Winter lay-up and cold start

**Stage question:** Does `applyMachineLayUp` charge 8,500 c and persist an off-season state; does `coldStartFailureRisk` give 0.25 when summer diesel is used in a freeze; is exposure loss capped at 8%/night and 6 nights/year; does a failed restart have an actionable recovery?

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
| Lay-up cost 8,500 c | `src/farmbench/engine/machinery-system.ts#MACHINE_LAY_UP_COST_CENTS` (line 2318) | source-verified | Confirmed |
| Tool posts one ledger line and stamps `laidUp` | `src/farmbench/tools/registry/machinery-logistics.ts#layUpToolEntry` (lines 1391-1529) | source-verified | Confirmed |
| Night auto lay-up in freeze season | `src/farmbench/engine/machinery-system.ts#applyMachineLayUp` (lines 2404-2527) | source-verified | Confirmed |
| Cold-start risk 0.25 with summer fuel | `src/farmbench/engine/machinery.ts#coldStartFailureRisk`, `#COLD_START_UPSET_PCT` (lines 1491-1500) | source-verified | Confirmed |
| Exposure loss capped at 8%/night | `src/farmbench/engine/machinery.ts#machineColdExposureLossPct` (lines 1525-1542) | source-verified | Confirmed |
| No 6-night annual cap | `src/farmbench/engine/machinery-system.ts#applyMachineColdExposure` (lines 2534-2605) | source-verified | Gap |
| No discrete failed-restart event/recovery | `coldStartFailureRisk` feeds condition loss only | source-verified | Gap |
| Frozen off cooler does not silently preserve saleable milk | tank temperature is tracked per tick independent of lay-up | source-verified | Confirmed |

## Trace

`lay_up_machine` or Night -> shed capacity check -> 8,500 c `repairs`/`cash` ledger -> `laidUp`, `layUpYearIndex`, `layUpThroughYearIndex`. Cold nights -> `applyMachineColdExposure` -> `machineColdExposureLossPct` -> condition loss with diminishing returns. Recovery after thaw is re-laying up / repairing, not a restart event.

## Source-verified specifics and gaps

- Lay-up and 8%/night exposure cap are live and exact.
- There is no six-night annual ceiling; exposure continues with diminishing returns (BT-04).
- There is no discrete "failed cold start" outcome with a retry path: the risk is folded into overnight condition loss. The prompt's "failed restart has an actionable recovery" is therefore only partly realised (Medium).
