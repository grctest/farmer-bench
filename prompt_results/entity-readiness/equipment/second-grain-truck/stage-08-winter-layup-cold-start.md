# Stage 8 - Winter lay-up and cold start

**Verdict: Partially functional** (source-verified).

## Required trace

| Element | Exact source symbol | Evidence |
|---|---|---|
| Lay-up cost 8,500 c, one ledger line, per machine | `src/farmbench/engine/machinery-system.ts#MACHINE_LAY_UP_COST_CENTS`; `src/farmbench/tools/registry/machinery-logistics.ts#layUpToolEntry` | source-verified |
| Night lay-up pass runs per machine | `#applyMachineLayUp` in `#createMachinerySystem` Night pass | source-verified |
| Cold-start risk 0.25 on summer fuel | `src/farmbench/engine/machinery.ts#coldStartFailureRisk`, `#COLD_START_UPSET_PCT` | source-verified |
| Overnight loss up to 8%, persisted per truck | `#machineColdExposureLossPct`; `#applyMachineColdExposure` (`coldStartRiskPct`, `coldExposureCount`, last-exposure stamps, `withRecomputedResale`) | source-verified |
| Feb-Apr axle frost applies to both | `src/farmbench/engine/calibrated-livestock.ts#axleLimitLb` (stage 2 gates) | source-verified |

## Findings

- **S25-F05 (Low)**: no hard six-exposure annual cap; loss attenuates with `coldExposureCount` but is not capped.
- **S25-F06 (Low)**: `applyMachineLayUp` hard-codes `automatic = true`, leaving its `layUpRequested` branch unreachable. The explicit tool lays up directly.
- Lay-up is per machine ID and needs shed floor space; a second truck consumes another `SHED_SQ_FT_PER_IMPLEMENT` of the same shed, so the second unit can be refused with `SHED_FULL` while the first is covered. That is a real shared limit, not a defect.
