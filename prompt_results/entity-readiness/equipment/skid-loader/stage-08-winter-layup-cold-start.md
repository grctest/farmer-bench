# Stage 8 - Winter lay-up and cold start

**Verdict: Partially functional** (source-verified).

## Required trace

| Element | Exact source symbol | Evidence |
|---|---|---|
| Lay-up 8,500 c, one ledger line | `src/farmbench/engine/machinery-system.ts#MACHINE_LAY_UP_COST_CENTS`; `src/farmbench/tools/registry/machinery-logistics.ts#layUpToolEntry` | source-verified |
| Night lay-up pass | `#applyMachineLayUp` in `#createMachinerySystem` Night pass | source-verified |
| Cold-start risk 0.25 on summer fuel | `src/farmbench/engine/machinery.ts#coldStartFailureRisk`, `#COLD_START_UPSET_PCT` | source-verified |
| Overnight loss up to 8%, persisted | `#machineColdExposureLossPct`; `#applyMachineColdExposure` (`coldStartRiskPct`, `coldExposureCount`, last-exposure stamps, `withRecomputedResale`) | source-verified |
| Feb-Apr axle frost restriction | `src/farmbench/engine/calibrated-livestock.ts#axleLimitLb` (haul gates only; a loader does not road-haul) | source-verified |

## Findings

- **SKL-F03 (Low)**: no hard six-exposure annual cap; the loss is attenuated by `coldExposureCount` but charged on every freezing night.
- **SKL-F04 (Low)**: `applyMachineLayUp` sets `const automatic = true`, so its `layUpRequested` branch and `NOT_REQUESTED` notice are unreachable. The explicit tool still lays up directly.
- Lay-up needs an intact covered shed with floor space; a second machine can be refused with `SHED_FULL`.
