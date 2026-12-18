# Stage 8: Winter lay-up and cold start

**Stage verdict: Partially functional** (source-verified; runtime not re-probed).

## Evidence matrix

| Gate | Status | Evidence |
|---|---|---|
| Exposed | PASS | `lay_up_machine` provider-visible with closed schema; `MACHINE_LAY_UP_COST_CENTS` |
| Reachable | PASS | tool checks shed, cash, busy state; Night pass runs in freeze season |
| Executed | PARTIAL | tool posts one 8,500¢ line; Night pass also lays up automatically (RT1-AUTO-LAYUP) |
| Effective | PASS | `laidUp` suppresses cold soak; cold-start risk gates binding and wear |
| Observable and recoverable | PASS | `NO_COVERED_STORAGE`, `SHED_FAILED`, `ALREADY_LAID_UP`, `unlay_machine` path |
| Settled and durable | PASS | ledger once per year; `layUpThroughYearIndex` carries cover into spring |
| Repeatable and economical | NOT VERIFIED | no fixed-seed run |

## Trace

`layUpToolEntry` (`src/farmbench/tools/registry/machinery-logistics.ts:1517`) validates a covered, intact `machine_shed` with free floor area (`SHED_SQ_FT_PER_IMPLEMENT`), cash ≥ `MACHINE_LAY_UP_COST_CENTS = 8,500` (`src/farmbench/engine/machinery-system.ts:2356`), and a non-busy machine; it returns explicit `NO_COVERED_STORAGE`/`SHED_FAILED`/`SHED_FULL` codes, posts one balanced `repairs`/`cash` line and stamps `laidUp`/`layUpYearIndex`/`layUpThroughYearIndex` (COMMON-08 resolved). `applyMachineLayUp` (machinery-system.ts:2442) runs at Night and posts the same cost for every idle machine in freezing season when a covered shed has room; its `automatic = true` makes the explicit-request branch dead (RT1-AUTO-LAYUP).

Cold start: `coldStartFailureRisk` (`src/farmbench/engine/machinery.ts:1589`) returns `COLD_START_UPSET_PCT = 0.25` (`:1585`) for summer diesel in freezing weather, 0 for winter grade; `machineCapabilityVerdict` (`machine-capability.ts:270-289`) refuses a bound order with `COLD_START_REFUSED` and enabling `refuel`. `machineColdExposureLossPct` (machinery.ts:1615) charges up to 8% per exposed night; `applyMachineColdExposure` (machinery-system.ts:2572) applies it through `withRecomputedResale` with decay `1/(1+0.25n)` and a hard annual cap of 6 nights (`MACHINE_COLD_EXPOSURE_ANNUAL_NIGHT_CAP`, machinery.ts:1609, applied at machinery-system.ts:2643) - prior RT1-03 is resolved in current source. A laid-up or covered machine takes zero loss. `applyFuelColdNotice` publishes `FUEL_GELLING_RISK` with the summer-grade cause. Evidence class: source-verified.

## Entity-specific checks

- A 250 L tank tractor with summer diesel in a freeze carries 25% start risk and is refused at binding until refuelled winter-grade.
- An exposed tractor loses at most six nights' condition per year with bounded per-night loss; lay-up removes exposure entirely.
- The tool and Night passes share one 8,500¢ annual cost guard; no double charge from the tool plus Night path for the same machine/year.

## Findings

- RT1-AUTO-LAYUP (Medium) - open. RT1-03 (annual exposure cap) resolved in source; prompt caveat note is stale. See `findings-and-fixes.md`.

Back to the [pack index](README.md).
