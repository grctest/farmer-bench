# Stage 6 - Settlement (soil water, ET, energy, NAV)

Config: seed 1 (no run), `realism_v1`, `standard`, 365 days.

## Gates

| Gate | Result |
|---|---|
| Exposed | Pass - completion path inside `applyFieldOperationCompletion` |
| Reachable | Pass |
| Executed | Pass (source) - synchronous at work-order completion |
| Effective | **Partial** - soil receives acreage-weighted effective mm; rights/energy are charged on ordered mm (`F27-01`) |
| Observable/recoverable | Pass - event rows, wasted mm |
| Settled/durable | Partial - over-charge persists in `usedMl` and cash |
| Repeatable/economical | Not established |

## Evidence matrix

| Claim | Source symbol | Class |
|---|---|---|
| Soil retains at most the field-capacity headroom | `src/farmbench/engine/water-rights.ts:1822-1835` (`retainedMm`) | SV |
| Wasted water is recorded on the event | `#wastedWaterMm` / `IrrigationEventState` | SV |
| Energy is priced from ordered mm, acres, well and tariff | `src/farmbench/engine/water-rights.ts#irrigationEnergyCostCents`, `#irrigationEnergyKwh` | SV |
| Rights consumption adds the pumped volume to `usedMl` | `src/farmbench/engine/water-rights.ts:1843-1850` | SV |
| ET-deficit yield is the live water-stress path | `src/farmbench/engine/yield.ts#etDeficitYieldFactor`, `#WATER_STRESS_KY` | SV |
| Soil water stress helper | `src/farmbench/engine/soil.ts#waterStress` | SV |
| Irrigation events must name a real field | `src/farmbench/engine/state/invariants-sensing-marketing-water.ts#assertSensingMarketingWaterState` | SV |

## Trace

- Tool: `irrigate_field` completion.
- Handler/engine: `applyIrrigateCompletion` in `water-rights.ts`.
- Night/scheduler: completion through the scheduler.
- Persisted state: `WaterState.rights.usedMl`, irrigation events, field soil water.
- Observation: event cost/volume, wasted mm.
- Ledger/NAV: pumping energy to `cash`/`utilities` (via the standard posting), right asset unchanged except usage.
- Rejection/recovery: over-allocation violation recorded, pass clamped.

## Notes

`stageWeight` and uniformity reduce what the soil receives; the prompt's "saved water cannot be counted twice through VRI and stage weighting" is exactly the boundary `F27-01` violates in the charging direction.
