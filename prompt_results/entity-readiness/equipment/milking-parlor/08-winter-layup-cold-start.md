# Winter lay-up and cold start

## Scope

Verify `applyMachineLayUp` charges 8,500¢ and persists an off-season state
across the year boundary, `coldStartFailureRisk` gives 0.25 when summer diesel
meets a freeze, `machineColdExposureLossPct` caps at 8%/night and 6 nights/year,
a failed cold start has an actionable recovery, and frozen water lines or icy
approaches are enforced before a winter milking runs.

## Evidence matrix

| Gate | Result | Evidence |
|---|---|---|
| Exposed | Pass | `lay_up_machine` (`layUpToolEntry`, `machinery-logistics.ts`) is provider-visible with an explicit schema; `unlay_machine` reverses it; `draw_machine_from_layup` alias resolves. `coldStartFailureRisk`, `machineColdExposureLossPct`, `MACHINE_COLD_EXPOSURE_ANNUAL_NIGHT_CAP` (6), `COLD_START_UPSET_PCT` (0.25) are exported. Evidence: source-verified. |
| Reachable | Pass | Automatic Night pass in freezing season (`applyMachineLayUp` inside `createMachinerySystem`), plus explicit tool. `NO_COVERED_STORAGE`, `SHED_FAILED`, `SHED_FULL`, `MACHINE_BUSY`, `INSUFFICIENT_FUNDS`, `ALREADY_LAID_UP` codes. Evidence: source-verified. |
| Executed | Pass | Both the tool and the Night pass post `MACHINE_LAY_UP_COST_CENTS` (8_500) once and stamp `laidUp`, `layUpStructureId`, `layUpYearIndex`, `layUpThroughYearIndex`, `layUpDay`. `applyMachineColdExposure` charges `machineColdExposureLossPct` clamped at 8% and stops after `coldExposureCount >= 6` in a machine-year; laid-up machines take 0. Evidence: source-verified. |
| Effective | Partial | `coldStartFailureRisk(winterDiesel, freezing)` returns 0.25 only when freezing and not winter diesel; it is consumed by `machineBreakdownProbability` and the observation. There is no persisted "failed cold start" event and no recovery action, and the parlor's live collect path never consults `winterDiesel` or `freezing` for a refusal. Evidence: source-verified. |
| Observable & recoverable | Partial | Observation publishes `laidUp`, `layUpDay`, `coldStartRiskPct`, `coldExposureApplicable`, `enablingTool: 'lay_up_machine'` and the `MACHINE_LAID_UP` notice. A failed cold start itself has no enabling-tool recovery object. Evidence: source-verified. |
| Settled & durable | Pass | Lay-up year stamps persist across the year boundary (`layUpThroughYearIndex`), cold-exposure counters are keyed by year (`lastColdExposureYearIndex/Day`, `coldExposureCount`), and the cost is ledger-settled once. Evidence: source-verified. |
| Repeatable | Pass (source) | Annual re-lay-up; explicit tool refuses a same-year re-lay-up (`ALREADY_LAID_UP`). Evidence: source-verified. |

## Trace

Night `createMachinerySystem` → `isFreezingSeason` → `applyMachineLayUp` →
`coveredShedForNightLayUp` → ledger post (8_500) → `laidUp` stamps →
`applyMachineColdExposure` → `machineColdExposureLossPct` (loss into condition,
`coldExposureCount++`) → observation.

Tool: `lay_up_machine` → `coveredShedForLayUp` → ledger post → same stamps.

## Verdict

**Partially functional** (source-verified): lay-up and cold exposure are live
and durable; a failed cold start has no recovery and there is no frozen-line /
icy-approach gate before winter milking.

## Findings

- **MP-F02 (High)**: `coldStartFailureRisk` produces no failed-cold-start state
  or recovery; the parlor can still be milked with summer diesel in a freeze.
- **MP-F01 (High)**: frozen water lines / icy approaches are not enforced
  before a winter milking.
- **MP-F12 (Low)**: collect weather ignores the year index.

