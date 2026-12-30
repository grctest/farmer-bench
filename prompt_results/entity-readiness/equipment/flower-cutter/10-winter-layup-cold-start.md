# 10 — Winter lay-up and cold start

## Verdict for this stage

**Fully functional** on the source path (post-remediation lay-up tool is live).

## Evidence matrix

| Check | Source symbol | Result | Evidence |
|---|---|---|---|
| Lay-up tool | `tools/registry/machinery-logistics.ts#layUpToolEntry` (`name:"lay_up_machine"`, line 1529) | provider-visible with explicit codes | source-verified |
| Storage required | `coveredShedForLayUp` | requires a covered, working shed with ≥200 sq ft free | source-verified |
| Failure codes | `lay_up_machine` | `UNKNOWN_MACHINE`, `ALREADY_LAID_UP`, `NO_COVERED_STORAGE`, `SHED_FAILED`, `SHED_FULL`, `UNKNOWN_IMPLEMENT`, `INSUFFICIENT_CASH` | source-verified |
| Fee | `MACHINE_LAY_UP_COST_CENTS = 8500` (`machinery-system.ts`) | one balanced ledger line | source-verified |
| State stamp | `laidUp`, `layUpYearIndex`, `layUpRequested` | blocks binding via `machineLaidUpForYear` | source-verified |
| Lying-up gate | `machineCapabilityVerdict` | refuses laid-up / lease-expired units | source-verified |
| Night lay-up | `machinery-system.ts#applyMachineLayUp` (line 2599) | freezing-season auto lay-up + explicit request | source-verified |
| Cold exposure | `applyMachineColdExposure` | caps exposure per night/year; uses `COLD_WEAR_MULTIPLIER = 4` | source-verified |
| Cold-start risk | `machinery.ts#coldStartFailureRisk` (line 1664); `COLD_START_UPSET_PCT = 0.25` | 0.25 risk unless winterised; capped total 0.6 | source-verified |
| Cold-start wear | `COLD_WEAR_MULTIPLIER = 4` | Night cold-soak wear multiplier | source-verified |
| Non-destructive retry | `lay_up_machine` rejects already-laid-up without debit | retry safe | source-verified |

## Trace

1. `lay_up_machine { machineId }` checks the machine exists, isn't already laid up
   this crop year, and that a covered shed has space; otherwise returns the
   specific refusal code.
2. On success it posts one `8500c` ledger line and stamps `laidUp`/`layUpYearIndex`;
   `machineLaidUpForYear` blocks dispatch and binding until the year rolls over.
3. At Night, `applyMachineLayUp` auto-lays-up idle kit in freezing season and
   honours explicit `layUpRequested`; `applyMachineColdExposure` applies cold wear
   (×4).
4. `coldStartFailureRisk` returns `0.25` (or 0 with winterised diesel) and feeds the
   `machineBreakdownProbability` cap; `machineColdExposureLossPct` bounds per-night loss.

## Proposed regression scenarios

- **Positive:** lay up a cutter in a working shed → `8500c` posted once, machine
  cannot be bound to a harvest order.
- **Negative:** no shed → `NO_COVERED_STORAGE`, no cash move; repeat call →
  `ALREADY_LAID_UP`, no second debit.
- **Cold start:** a non-winterised unit in freezing weather has risk 0.25, not 0.
