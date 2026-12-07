# Stage 08 - Winter lay-up and cold start

**Stage question:** Does `applyMachineLayUp` charge 8,500 c and persist off-season state; does `coldStartFailureRisk` give 0.25 in a freeze on summer diesel; is exposure capped at 8%/night and 6 nights/year; does a failed cold start have an actionable recovery; can an early-season calibration not run while laid up or frozen?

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
| Lay-up 8,500 c and state | `src/farmbench/engine/machinery-system.ts#MACHINE_LAY_UP_COST_CENTS` (2318), `#applyMachineLayUp` (2404-2527) | source-verified | Confirmed |
| Tool path with explicit codes | `src/farmbench/tools/registry/machinery-logistics.ts#layUpToolEntry` (1391-1529) | source-verified | Confirmed |
| Cold-start risk 0.25 | `src/farmbench/engine/machinery.ts#coldStartFailureRisk` (1494-1500) | source-verified | Confirmed |
| 8%/night cap | `#machineColdExposureLossPct` (1525-1542) | source-verified | Confirmed |
| No 6-night annual cap | `src/farmbench/engine/machinery-system.ts#applyMachineColdExposure` (2534-2605) | source-verified | Gap |
| Calibration blocked when laid up / frozen | `src/farmbench/tools/registry/machinery-logistics.ts` lines 165-204 | source-verified | Confirmed |

## Trace

`lay_up_machine` or Night -> shed check -> 8,500 c -> `laidUp`. Freezing night -> cold exposure loss. `calibrate_equipment` -> MACHINE_LAID_UP / FROZEN_GROUND gates.

## Source-verified specifics and gaps

- Lay-up and the freeze/laid-up calibration gates are live (source-verified).
- No six-night ceiling and no discrete failed-restart event with recovery (Low/Medium).
