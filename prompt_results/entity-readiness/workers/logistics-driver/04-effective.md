# Stage 4 - Effective

**Gate:** the intended production, quality, risk, compliance or economic variable changes; dependent reads and settlement consume persisted truth rather than caller labels; every sale outlet enforces the same gates.

## Evidence matrix

| Check | Evidence | Class |
|---|---|---|
| Weight math uses one bushel weight for every crop | `DEFAULT_BUSHEL_WEIGHT_LB = 56` (`src/farmbench/engine/elevator.ts:40`) applied to all crops in `haulLoadGate` (`crop-haul.ts:410`, `:419`) and `scheduler/index.ts:445` | source-verified |
| Frost axle limit enforced Feb-Apr | `axleLimitLb(month)` and `SPRING_FROST_AXLE_LIMIT` (`crop-haul.ts:425-447`) | source-verified |
| GVW enforced | `MACHINERY_LIMITS.grossVehicleWeightLb` (`crop-haul.ts:420-430`) | source-verified |

## Trace

- Tool: haul order
- Mutation: load acceptance
- Observation: observe-views shows AXLE_FROST_LIMIT (`observe-views.ts:4661`)
- Symbols: `DEFAULT_BUSHEL_WEIGHT_LB`, `haulLoadGate`
- Class: source-verified

## Assessment

Partial: the gates are live but calibrated on 56 lb/bu for every crop - see LOG-A1.
