# Stage 1 - Orientation

Does the water readout expose drought severity, discounted well capacity and pumping energy before an order is planned?

## Verdict: Partially functional

## Evidence matrix

| Check | Result | Evidence | Class |
|---|---|---|---|
| Water status tool | `get_water_status` | `src/farmbench/tools/registry/water.ts:107-241` | source-verified |
| Drought severity disclosed | `severity = droughtSeverityForState(state)` | `src/farmbench/tools/registry/water.ts:119` | source-verified |
| Source availability under drought | `availabilityFactor`, `capacityLpm` at severity | `src/farmbench/tools/registry/water.ts:152-171` | source-verified |
| Source cost per ML | `costCentsPerMl` | `src/farmbench/tools/registry/water.ts:169` | source-verified |
| Recommended source / blocked reason | `recommendedSourceId`, `recommendationBlocked{reason,enablingTool}` | `src/farmbench/tools/registry/water.ts:190-201` | source-verified |
| Rights remaining | litres remaining per right | `src/farmbench/tools/registry/water.ts:208-213` | source-verified |
| Per-field well capacity in mm | **Not exposed** | - | source-verified |
| Projected pumping energy for a pass | **Not exposed** (only tariff and recent events) | `src/farmbench/tools/registry/water.ts:169,182-186` | source-verified |
| Irrigation window advice | stage weight per field | `src/farmbench/tools/registry/water.ts:214-223` | source-verified |

## Per-stage trace

- **Tool / schema:** `get_water_status` (water domain, every phase).
- **Registration / availability:** always available.
- **Handler:** read-only projection.
- **Engine mutation:** none.
- **Scheduler / Night caller:** weather/events write drought state that this reads.
- **Persisted state / invariants:** `state.water.rights`, wells, irrigation events.
- **Observation / alert:** `recommendationBlocked` with `buy_water_right` for a fully unavailable source.
- **Ledger / NAV:** none.

## Notes

Severity, drought-discounted source capacity and tariffs are visible. What is missing before an order is a per-field `wellCapacityMm` (the exact number the feasibility gate compares against) and a projected energy cost for a planned mm/acres pass; the agent only learns the remaining capacity from a refusal. See WD-03.
