# Stage 3 - Feasibility

Does `checkIrrigationFeasibility` refuse a pass whose litres exceed discounted capacity, with a specific enabling tool?

## Verdict: Partially functional

## Evidence matrix

| Check | Result | Evidence | Class |
|---|---|---|---|
| Depth/acres validation | finite, positive, on-field | `src/farmbench/engine/water-rights.ts:643-652` | source-verified |
| Burst gate | refuses out-of-service system | `src/farmbench/engine/water-rights.ts:653-670` | source-verified |
| No water right | `NO_WATER_RIGHT` | `src/farmbench/engine/water-rights.ts:678-684` | source-verified |
| Soil gates | `SOIL_SATURATED`, `BELOW_WILTING_POINT` | `src/farmbench/engine/water-rights.ts:686-718` | source-verified |
| Right acreage/volume | `WATER_RIGHT_ACREAGE_EXCEEDED`, `WATER_RIGHT_EXCEEDED` | `src/farmbench/engine/water-rights.ts:719-745` | source-verified |
| Drought-discounted capacity | `wellCapacityMm(well, acres, severity) - pumpedToday` | `src/farmbench/engine/water-rights.ts:746-749` | source-verified |
| Refuses over-capacity | `WELL_CAPACITY_EXCEEDED` | `src/farmbench/engine/water-rights.ts:750-760` | source-verified |
| Enabling tool on capacity refusal | **No** - data has field/well/remaining/requested only | `src/farmbench/engine/water-rights.ts:754-759` | source-verified |
| Tool propagates refusal | returns `feasibility.data` unchanged | `src/farmbench/tools/registry/field-work-irrigation-gates.ts:82-84` | source-verified |

## Per-stage trace

- **Tool / schema:** irrigation work-order creation (`irrigate_field`).
- **Registration / availability:** standard field work.
- **Handler:** `checkIrrigationFeasibility` called from the irrigation gate.
- **Engine mutation:** none on refusal; an accepted pass later settles water use and energy.
- **Scheduler / Night caller:** synchronous at order creation.
- **Persisted state / invariants:** rights usedMl, pumped-today litres.
- **Observation / alert:** refusal code and numbers returned; no enabling tool for capacity.
- **Ledger / NAV:** none at the gate.

## Notes

The refusal is correctly capacity-based and drought-discounted (`remainingCapacityMm` is reported). The gap is that it does not tell the agent what to do next - unlike the burst/asset gates which carry `enablingTool`. See WD-02.
