# Stage 8 - Winter lay-up and cold start

**Verdict: Partially functional** (source-verified).

## Required trace

| Element | Exact source symbol | Evidence |
|---|---|---|
| Lay-up 8,500 c, one ledger line | `src/farmbench/engine/machinery-system.ts#MACHINE_LAY_UP_COST_CENTS`; `src/farmbench/tools/registry/machinery-logistics.ts#layUpToolEntry` | source-verified |
| Night lay-up pass | `#applyMachineLayUp` in `#createMachinerySystem` | source-verified |
| Laid-up state persists across the year boundary | `layUpYearIndex`, `layUpThroughYearIndex`; `#machineLaidUpForYear` | source-verified |
| Cold-start risk 0.25 | `src/farmbench/engine/machinery.ts#coldStartFailureRisk`, `#COLD_START_UPSET_PCT` | source-verified |
| Cold exposure up to 8%/night, persisted | `#machineColdExposureLossPct`; `#applyMachineColdExposure` | source-verified |

## Findings

- **BT-F03 (Low)**: no hard six-night annual cap; loss attenuates with `coldExposureCount`.
- **BT-F04 (Low)**: `applyMachineLayUp` hard-codes `automatic = true`, making its `layUpRequested` branch unreachable.
- A laid-up tank is not serviceable (`bulkTankServiceable`), so milk cannot be accepted/cooled while stored - the off-season state is real, not a notice.
