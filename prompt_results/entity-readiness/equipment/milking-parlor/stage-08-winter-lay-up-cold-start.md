# Stage 8 - Winter lay-up and cold start

## Stage question

Does `applyMachineLayUp` charge 8,500 c and persist an off-season state; does `coldStartFailureRisk` give 0.25 with summer diesel in a freeze; does `machineColdExposureLossPct` cap at 8% per night; does a failed cold start have an actionable recovery; and are frozen water lines or icy approaches enforced before a winter milking?

## Gate verdicts

| Gate | Verdict | Evidence class |
|------|---------|----------------|
| Exposed | Pass | source-verified |
| Reachable | Pass | source-verified |
| Executed | Pass | source-verified |
| Effective | Partial | source-verified |
| Observable & recoverable | Partial | source-verified |
| Settled & durable | Pass | source-verified |
| Repeatable & economical | Not verified | no runtime probe |

## Evidence matrix

| Claim | Exact file:line or symbol | Evidence class | Verdict |
|-------|--------------------------|----------------|---------|
| Lay-up 8,500 c and persisted year | `src/farmbench/engine/machinery-system.ts:2318`, `:2404-2527` | source-verified | Confirmed |
| Cold exposure for winter-eligible machines | `machinery-system.ts:2555-2600` | source-verified | Confirmed |
| 8% per-night cap | `src/farmbench/engine/machinery.ts:1525-1542` | source-verified | Confirmed |
| No fuel tank on the parlor | `equipment.json` (`fuel_capacity_l: null`) | source-verified | Confirmed |
| Cold-start risk not applied to milking | `coldStartFailureRisk` needs a fuel tank; milking never calls it | source-verified | **MP-M2** |
| Frozen/icy approach not refused | milking does not gate on freezing ground | source-verified | **MP-M2** |
| Lay-up blocks milking | `registry-livestock.ts:1450-1465` (`parlor.laidUp === true`) | source-verified | Confirmed |

## Full trace

1. **Public tools** - `lay_up_machine`, collect.
2. **Schema** - `machineId`.
3. **Handler** - lay-up; collect.
4. **Engine mutation** - `laidUp`, cold exposure.
5. **Scheduler/Night** - lay-up and cold exposure.
6. **Observation** - cold-exposure notice, lay-up notice.
7. **Ledger/NAV** - 8,500 c.
8. **Invariants** - lay-up year.

## Source-verified specifics and gaps

- The parlor is `winterExposureEligible`, so it can lose condition overnight when not laid up.
- **MP-M2**: because the parlor has no fuel tank, the 0.25 cold-start mechanic never applies to milking, and there is no gate for frozen water lines or ice at the entrance. Winter milking is only more expensive in wear.
- The decaying cold-exposure model is shared with the other entities (no hard six-night cap).
