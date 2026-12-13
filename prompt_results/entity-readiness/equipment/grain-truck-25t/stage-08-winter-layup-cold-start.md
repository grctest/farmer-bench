# Stage 8 - Winter lay-up and cold start

**Verdict: Partially functional** (source-verified).

## Required trace

| Element | Exact source symbol | Evidence |
|---|---|---|
| Lay-up cost 8,500 c, one ledger line | `src/farmbench/engine/machinery-system.ts#MACHINE_LAY_UP_COST_CENTS`; `src/farmbench/tools/registry/machinery-logistics.ts#layUpToolEntry` | source-verified |
| Night lay-up pass | `src/farmbench/engine/machinery-system.ts#applyMachineLayUp`, called in `#createMachinerySystem` Night pass | source-verified |
| Cold-start risk 0.25 on summer fuel in a freeze | `src/farmbench/engine/machinery.ts#coldStartFailureRisk`, `#COLD_START_UPSET_PCT` | source-verified |
| Overnight cold-soak loss up to 8% | `src/farmbench/engine/machinery.ts#machineColdExposureLossPct`; `src/farmbench/engine/machinery-system.ts#applyMachineColdExposure` | source-verified |
| Exposure consumes persisted state (condition, resale, count, risk stamp) | `#applyMachineColdExposure` writes `coldStartRiskPct`, `lastColdExposureYearIndex/Day`, `coldExposureCount` via `withRecomputedResale` | source-verified |
| Feb-Apr axle frost restriction during cold months | `src/farmbench/engine/calibrated-livestock.ts#axleLimitLb`; haul gates (stage 2) | source-verified |

## Findings

- **T25-F05 (Low)**: there is no hard six-exposure annual cap. Loss is attenuated by `Math.max(0.1, 1/(1 + exposureCount*0.25))` but a machine can be charged on every freezing night. The prompt's "at most 6 exposures a year" is not implemented as a cap.
- **T25-F06 (Low)**: `applyMachineLayUp` sets `const automatic = true`, so the `else if (...layUpRequested...)` branch and its `NOT_REQUESTED` notice are unreachable. The explicit `lay_up_machine` tool still lays up directly (it sets `laidUp` and `layUpRequested: false`), and the Night pass auto-lays-up when a covered shed has space.
- Lay-up requires a covered, intact shed with free floor space; without one, `NO_COVERED_STORAGE` (tool) / `NO_COVERED_SHED` (Night) is posted and cold soak continues.
- No cold-start runtime probe was performed.
