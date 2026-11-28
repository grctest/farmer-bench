# Stage 3 — Timed AI (Partially functional)

Night timed-AI resolves on the recorded AI date with weather, efficacy and seeded outcome, but sire selection is advisory and year-end intervals are compressed.

## Gate matrix

| Gate | Status | Evidence class | Exact source |
|---|---|---|---|
| Executed | Pass | source-verified | `advanceReproductionNight:215-265` skips uncompleted protocols and compares absolute ordinal to `aiDay` |
| Effective | Partial | source-verified | `conceptionProbability({semenSku:'standard',heatDetection:'synchronized',tMaxC})` (`:230-235`); draws on `breeding.conception` stream (`:247`) |
| Economics | Pass | source-verified | fee debited at booking; one-time completion (`completed:true`) |
| Sire effect | Fail | source-verified | `syncProtocolConception` has no Night caller (`livestock-genetics.ts:793-808`) |

## Trace

`weatherForRunDay` supplies `tMaxC`; `succeeded = draw < chance * profile.efficacy`. `RNG_STREAMS` isolates `breeding.conception`. AR-02 means a protocol booked near day 365 gets `aiDay=365`, so resolution can be the next Night rather than 7/10/14 days later. AR-03 means a selected sire cannot change the draw.

## Evidence matrix

| Claim | Class | Source |
|---|---|---|
| Night resolution live | source-verified | `advanced-reproduction.ts#advanceReproductionNight:215` |
| Standard semen regardless of selection | source-verified | `:230-235` |
| Sire helpers uncalled | source-verified | `livestock-genetics.ts:775,793,808` |

Findings AR-02 (high), AR-03 (medium). No runtime probe.
