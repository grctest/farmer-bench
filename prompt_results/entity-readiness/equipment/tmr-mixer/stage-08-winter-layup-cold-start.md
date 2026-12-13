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
| Frozen feed cannot be silently mixed | `mix_tmr` (`FEED_FROZEN` unless `trafficOverride`) | source-verified |

## Findings

- **TMR-F04 (Low)**: no hard six-night annual cap; the loss is attenuated by `coldExposureCount`, not capped.
- **TMR-F05 (Low)**: `applyMachineLayUp` hard-codes `automatic = true`, making its `layUpRequested` branch unreachable.
- A cold-start risk is a persisted `coldStartRiskPct` stamp with a winter-grade `refuel` recovery; frozen silage is refused at the mix gate (stage 3), so it cannot be silently mixed.
