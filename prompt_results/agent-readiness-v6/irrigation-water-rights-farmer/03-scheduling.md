# Stage 3 - Scheduling

Config: seed 1 (no run), `realism_v1`, `standard`, 365 days.

## Gates

| Gate | Result |
|---|---|
| Exposed | Pass - `irrigate_field`, `schedule_irrigation`, `inspect_pivot` registered |
| Reachable | Pass - M/A/E; machine/operator, right, well, no burst |
| Executed | Pass (source) - work order binds or queues with activation hint |
| Effective | Pass (source) - stage weight and uniformity shape effective mm |
| Observable/recoverable | Pass - pump-dependent order block code, feasibility rejection |
| Settled/durable | Pass (source) - one irrigation event per order id, rights updated |
| Repeatable/economical | Not established |

## Evidence matrix

| Claim | Source symbol | Class |
|---|---|---|
| Order-time gates are shared by irrigate/schedule/fertigation | `src/farmbench/tools/registry/field-work-irrigation-gates.ts#assertIrrigationOrderGates` | SV |
| Caller moisture/grade/price/permit keys are echoed as ignored | `src/farmbench/engine/water-rights.ts#resolveIrrigationCallerInputs`, `#resolveWaterCallerInput` | SV |
| Stage weights peak 1.5 corn flowering, 1.4 soybean/potato fill, 1.3 sugar beet | `#IRRIGATION_STAGE_WEIGHTS`, `#irrigationStageWeight` | SV |
| Pivot uniformity floors delivered depth at 0.5 | `#pivotUniformityFactor` | SV |
| Pump-dependent orders are re-checked at Night | `src/farmbench/engine/infrastructure-assets.ts#applyPumpDependentOrderExposure` | SV |
| Burst pipe refuses irrigation until repaired | `#pipeBurstIrrigationGate`, `#PIPE_BURST_IRRIGATION_CODE` | SV |

## Trace

- Tools: `irrigate_field` (M/A/E), `schedule_irrigation` (M/A/E, sensor advice), `inspect_pivot` (`*`).
- Availability: right with remaining allocation, serviceable well/pump, no burst, trafficable.
- Handler/engine mutation: creates `irrigate` work order; completion consumes water.
- Scheduler/Night: scheduler dispatch; Night re-check of pump-dependent orders.
- Persisted state: `WaterState.rights[].usedMl`, irrigation events bounded to `MAX_IRRIGATION_EVENTS`.
- Observation: pivot uniformity, water window advice, block notices.
- Ledger/NAV: pumping energy cost at completion.
- Rejection/recovery: over-allocation records a violation while clamping; capacity shortfall notice.

## Notes

Over-allocation is "free will but inspectable": the pass is clamped and a violation is recorded for the inspection lottery.
