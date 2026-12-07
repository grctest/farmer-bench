# Stage 8 - Winter lay-up and cold start

## Stage question

Does `applyMachineLayUp` charge 8,500 c and persist an off-season state across the year boundary; does `coldStartFailureRisk` give 0.25 with summer diesel in a freeze; does `machineColdExposureLossPct` cap at 8% per night; does a failed cold start have an actionable recovery; and can frozen feed be silently mixed?

## Gate verdicts

| Gate | Verdict | Evidence class |
|------|---------|----------------|
| Exposed | Pass | source-verified |
| Reachable | Pass | source-verified |
| Executed | Pass | source-verified |
| Effective | Pass | source-verified |
| Observable & recoverable | Pass | source-verified |
| Settled & durable | Pass | source-verified |
| Repeatable & economical | Not verified | no runtime probe |

## Evidence matrix

| Claim | Exact file:line or symbol | Evidence class | Verdict |
|-------|--------------------------|----------------|---------|
| Lay-up cost 8,500 c | `src/farmbench/engine/machinery-system.ts:2318` | source-verified | Confirmed |
| Lay-up persisted for the year | `machinery-system.ts:2475-2498` (`laidUp`, `layUpYearIndex`, `layUpThroughYearIndex`) | source-verified | Confirmed |
| Cold-start risk 0.25 | `src/farmbench/engine/machinery.ts:1491-1500` | source-verified | Confirmed |
| Exposure cap 8% per night | `machinery.ts:1525-1542` | source-verified | Confirmed |
| Laid-up machine takes no exposure | `machinery-system.ts:2564` (`layUpCoverActive`) | source-verified | Confirmed |
| Frozen feed refused unless forced | `src/farmbench/tools/registry/inputs.ts:940-945` (`FEED_FROZEN`) | source-verified | Confirmed |
| Lay-up tool explicit codes | `src/farmbench/tools/registry/machinery-logistics.ts:1394-1470` | source-verified | Confirmed |

## Full trace

1. **Public tools** - `lay_up_machine`.
2. **Schema** - `machineId`, `structureId`.
3. **Handler** - `lay_up_machine`.
4. **Engine mutation** - `laidUp`, lay-up year, shed binding.
5. **Scheduler/Night** - `applyMachineLayUp`, `applyMachineColdExposure`.
6. **Observation** - `MACHINE_COLD_EXPOSURE`, lay-up notice.
7. **Ledger/NAV** - 8,500 c storage prep.
8. **Invariants** - lay-up year bounded.

## Source-verified specifics and gaps

- Frozen silage cannot be silently mixed; it is refused with `FEED_FROZEN` unless `trafficOverride` is set.
- Cold exposure applies to the wagon because it enters the fuel regime at purchase (fuel tank stamped from the catalog? the TMR catalog tank is null, so `fuelTankL` is undefined and `winterExposureEligible: true` still exposes it).
- No gap found beyond the shared decaying-exposure note in the pivot audit.
