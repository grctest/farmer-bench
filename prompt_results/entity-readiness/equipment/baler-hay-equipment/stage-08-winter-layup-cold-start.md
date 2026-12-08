# Stage 8 — Winter lay-up and cold start

**Question:** Does lay-up charge 8,500¢, persist off-season state across the year boundary, and do cold-start risk and exposure loss have caps and recovery?

## Gate verdicts

| Gate | Verdict | Evidence class |
|------|---------|----------------|
| Exposed | Pass | source-verified |
| Reachable | Pass | source-verified |
| Executed | Pass | source-verified |
| Effective | Pass — Night auto lay-up posts the 8,500¢ charge (enhancement correction) | source-verified |
| Observable & recoverable | Pass | source-verified |
| Settled & durable | Pass | source-verified |
| Repeatable & economical | Not re-probed | — |

## Evidence matrix

| Claim | Location | Class | Verdict |
|-------|----------|-------|---------|
| Lay-up tool charges 8,500¢ once | `src/farmbench/tools/registry/machinery-logistics.ts:1394`; `MACHINE_LAY_UP_COST_CENTS` `src/farmbench/engine/machinery-system.ts:2318` | source-verified | Pass |
| Explicit non-destructive codes and ledger line | `NO_COVERED_STORAGE`/`SHED_FAILED`/`SHED_FULL` `machinery-logistics.ts:1445-1465` | source-verified | Pass |
| Night auto lay-up persists `laidUp`/`layUpYearIndex` | `applyMachineLayUp` `src/farmbench/engine/machinery-system.ts:2404` | source-verified | Pass |
| Night auto lay-up does **not** post the 8,500¢ | `applyMachineLayUp` (no ledger) vs tool | source-verified | **Invalidated:** `applyMachineLayUp` now posts repairs/cash at `machinery-system.ts:2457-2474` |
| Cold-start failure 0.25 with summer fuel in freeze | `coldStartFailureRisk` `src/farmbench/engine/machinery.ts:1494`; `COLD_START_UPSET_PCT` `:1491` | source-verified | Pass |
| Exposure loss capped 8%/night with diminishing repeat | `machineColdExposureLossPct` `:1525`; Night exposure `machinery-system.ts:2540` | source-verified | Pass |
| Un-lay-up is a priced reversal | `unlay_machine` `machinery-logistics.ts` (~`:1620`) | source-verified | Pass |

## Trace

Freezing season → Night `applyMachineLayUp` finds a covered shed and stamps `laidUp`/`layUpYearIndex`/`layUpThroughYearIndex` → `machineLaidUpForYear` gates activation → `MACHINE_LAID_UP` refusal with `unlay_machine` enabling tool → cold exposure pass charges condition loss for exposed machines → `coldStartRiskPct` disclosed in `get_machinery_status`.

## Specifics and gaps

- Wet bales in storage are not "frozen in time": `advanceForageNight` keeps drawing combustion/spoilage regardless of season.
- **Enhancement correction:** the Night path does charge. `applyMachineLayUp` posts the 8,500¢ entry at `machinery-system.ts:2457-2474`; BALER-07 is invalidated. The remaining asymmetry is the missing cash guard on the Night path (NEW-01 in `findings-and-fixes.md`).
