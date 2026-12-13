# Stage 10 - Winter lay-up and cold start

Verdict: **Pass** (source-verified).

## Evidence matrix

| Gate | Evidence | Class |
| --- | --- | --- |
| Lay-up charges the published fee and stores the machine | `src/farmbench/tools/registry/machinery-logistics.ts#lay_up_machine`: 8,500c ledger line (`MACHINE_LAY_UP_COST_CENTS`), stamps `laidUp`, `layUpYearIndex`, `layUpStructureId`, `layUpThroughYearIndex` | source-verified |
| Explicit non-destructive refusals | `NO_COVERED_STORAGE`, `SHED_FAILED`, `SHED_FULL`, `INSUFFICIENT_FUNDS`, `MACHINE_BUSY`, `ALREADY_LAID_UP` | source-verified |
| Laid-up machine cannot be hitched | `src/farmbench/engine/machinery.ts#machineLaidUpForYear` -> `MACHINE_LAY_UP` with `unlay_machine` | source-verified |
| Night lay-up pass | `src/farmbench/engine/machinery-system.ts#applyMachineLayUp` runs in freezing season with the same shed/cost gates | source-verified |
| Cold exposure capped per night | `#machineColdExposureLossPct` (severity capped 0..1, loss bounded) | source-verified |
| Cold-start risk | `#coldStartFailureRisk` (`COLD_START_UPSET_PCT = 0.25` when summer diesel below freezing; winter diesel 0) | source-verified |
| Un-lay-up and retry are real transitions | `unlay_machine` and `draw_machine_from_layup` entries in `machinery-logistics.ts`; refuel clears the start risk | source-verified |

The cutter has no onboard tank, so it is exposed through the implement water-freeze path (`#sprayerWaterFreezeRisk` via `winterExposureEligible`) rather than fuel gelling; lay-up clears the exposure.

## Trace

`lay_up_machine` -> ledger + machine stamps -> `machineCapabilityVerdict` blocks binding -> `unlay_machine` -> binding again. Observation: `get_machinery_status.laidUp/layUpYearIndex/layUpDay`. Invariants: lay-up structure reference exists (`src/farmbench/engine/state/invariants.ts`).

## Gaps

None.
