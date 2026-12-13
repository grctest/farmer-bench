# Verification

## Run identity

Seed 1 (repeats 2, 3); ruleset `standard`; standard diversified farm;
observability `full`; livestock detail `herd`; perturbation `baseline`;
difficulty `standard`; stance `pragmatist`; 365 days (730 for carryover).
**Runtime not re-probed.**

## Source-derived checks

| Check | Result | Evidence |
|---|---|---|
| Pivot catalog row with irrigate/winterise capabilities | pass | `equipment.json` pivot row |
| Water-system opening structure | pass | `scenario.ts` STRUCTURES `water_system` |
| Irrigation permit/well gates | pass | `field-work-irrigation-gates.ts#assertIrrigationOrderGates` |
| Energy cost integer settlement | pass | `water-rights.ts#irrigationEnergyCostCents` |
| Pivot uniformity reaches delivery | pass | `water-rights.ts#pivotUniformityFactor` |
| Winterisation deadline + burst | pass | `water-rights.ts#winterisationStatus`, `#burstPipeOutcome` |
| Burst bill once-only at Night | pass | `agronomy-charges.ts#settleAgronomyCharges` |
| Burst bill funds guard | **fail** | F3 |
| `repair_burst_pipe` reads posted cost | **fail** | F4 |
| Pump-dependent orders gate | pass | `infrastructure-assets.ts:2711` |
| Runoff stamps persist | pass | `drainageRunoffStampsFor` |
| Drought outlet reaches price | **fail** | F1 |
| `inspect_pivot` requires a pivot | **fail** | F2 |
| Caller uniformity handling matches published 'refused' | **fail** | F2 |
| Well condition decays | **fail** | F5 |
| Trough history bounded per record | **fail** | F6 |

## Authorized probes

None.

## Replay and year-boundary assertions

Source once-key/idempotency and year-stamped winterisation are asserted. Not
executed: replay of a burst/repair, a 730-day right-expiry carryover, or a
drought sale. Recommended before ranking.

## Non-re-probed statements

All runtime behavior is **not re-probed**. No tests, lint, typecheck,
`lat check`, full checks or providers were run.

## Queries used

`irrigation_pivot|water_system`, `applyIrrigateCompletion|checkIrrigationFeasibility|wellCapacityMm|pivotUniformityFactor|walkPivotInspection|servicePivot`,
`winterisationStatus|burstPipeOutcome|applyBurstToField|pipeBurstIrrigationGate|settleAgronomyCharges`,
`pumpDependentOrdersGate|drainageRunoffStampsFor`, `resolveDroughtOutlets|droughtOutletAdvisory`,
`uniformityPct|growthStage|resolveIrrigationAuthority|WATER_CALLER_INPUT_HANDLING`,
`inspect_pivot|troughChecks`, `hasIrrigationSystem`, `burstCostPosted|repair_burst_pipe`.
