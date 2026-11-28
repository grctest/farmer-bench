# Stage 6: consequences

**Verdict:** Partially functional.

## Evidence matrix

| Claim | Public tool / action | Exposed / reachable | Handler -> engine mutation | Scheduler / Night caller | Persisted state / invariant | Observation / alert | Ledger / NAV settlement | Source symbol | Evidence |
|---|---|---|---|---|---|---|---|---|---|
| Completed spray closes REI on the field | `activate_work_order`, completion | `applySprayWorkOrder` stamps `field.rei.untilTick` | REI stamp written from label hours | scheduler completion | `field.rei` validated by foundation invariant | remaining REI ticks in observation | n/a | crop-operations.ts:778, invariants-foundation.ts:77-85 | source-verified |
| Supervisor-override consequence has a live path | `activate_work_order` override | `reiEntryBlocked` + `reiOverrideConsequence` called at activation | Illness/WPS consequence persisted | activation | `field.rei.override` seam | notice code `REI_OVERRIDE_ILLNESS` | consequence cost | registry-work-order-activation.ts:746-769, application-constraints.ts:1200-1251 | source-verified |
| `reiEntryOutcome` has no live caller | n/a (engine helper) | Defined once; full-tree scan shows no external caller | n/a | n/a | n/a | n/a | n/a | crop-interventions.ts:359 | source-verified |
| Drift complaints and resistance persist | `spray_field` | `applySprayDriftComplaints`, `resistanceFactorAfterSpray` live | neighbour complaint + resistance factor | Night inspection / standing | complaint + standing state | alerts | priced spray standing multiplier | community.ts, weather.ts | source-verified |

## Complete source trace

Completion stamps `field.rei.untilTick` from the product's REI hours; the activation path independently blocks entry while `reiEntryBlocked` is true and applies a persisted `reiOverrideConsequence` (illness/WPS notice) when a supervisor override is acknowledged. `REI_OVERRIDE_MODES` is published read-only. `reiEntryOutcome` exists only as a definition (L-03) and must not be credited as a second consequence path. Drift complaints flow through `applySprayDriftComplaints`/`recordNeighbourComplaint` and `driftDepositionFactor`; resistance accumulation is consumed at the next booking.

## Stage findings

- L-03: `reiEntryOutcome` dead helper; use the live activation-side override consequence.

## Evidence class note

All rows are **source-verified** against current `src/farmbench`. No dispatcher probe was run (**runtime behavior not re-probed**).

Return to [README.md](README.md) · [findings-and-fixes.md](findings-and-fixes.md)
