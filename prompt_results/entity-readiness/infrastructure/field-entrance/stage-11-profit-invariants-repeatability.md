# Stage 11 - Profit, invariants and repeatability

Verdict: **partially functional technically, Not verifiable economically**.

## Evidence matrix

| Element | Surface / symbol | Evidence | Result |
| --- | --- | --- | --- |
| Invariants | `assertInfrastructureState` via `assertStateInvariants` - state/invariants.ts:200 | source-verified | pass |
| Persistence across year | origin-based overdue clock - infrastructure-service.ts:103-115 | source-verified | pass |
| Registration cost | 100_000c - infrastructure-service.ts:85-94 | source-verified | pass |
| Inspection cost | none charged by `inspect_infrastructure_asset` - infrastructure.ts:207-245 | source-verified | pass |
| Repair cost | `round(100_000*0.15)` = 15_000c - infrastructure.ts:176 | source-verified | pass |
| Due cadence | every 180 days = 2 inspections/yr - infrastructure-service.ts:55-56 | source-verified | pass |
| Failure risk at full condition, on time | `((100-100)/100)*0.2 + 0*0.002 = 0` - infrastructure-assets.ts:3112-3115 | source-verified | pass |
| Second-year history | `failedYearIndex`, `lastInspectedYearIndex`, `registeredYearIndex` persist on the asset | source-verified | pass |
| Fixed-seed economics artifact | none located for field entrance | n/a | **not verifiable** |

## Arithmetic reconciliation (fixed setup, no runtime probe)

A field entrance registered at 100% condition and inspected on its due day faces failure
risk `0` (`(100-100)/100*0.2 + 0*0.002`), and inspection is free. A diligent
agent can therefore hold a field entrance indefinitely with no operating cost beyond the
one-time 100_000c capital (which NAV offsets) and no condition wear. Repair
(15_000c) is only forced by weather/flood damage or by neglected inspections.
This means there is no positive economic return to measure in the fixed setup:
the entity is a capital placeholder plus an insurance-like block-avoidance,
not a profit centre.

## Notes

- Because there is no passive decay and inspection is free, the entity's
  "economical" gate cannot be demonstrated without a dispatcher run; it is not
  claimed. See F-FIELD-ENTRANCE-5 and F-FIELD-ENTRANCE-10.
- Invariants cover bounds/ids/failure-date completeness but do not assert that
  `field.infrastructureServiceFactor` has a consumer (it is dead state).
