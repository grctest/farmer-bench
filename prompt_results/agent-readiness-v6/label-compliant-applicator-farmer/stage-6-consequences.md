# Stage 6: consequences

**Verdict:** Partially functional.

## Evidence matrix

| Claim | Public tool / action | Exposed / reachable | Handler -> engine mutation | Scheduler / Night caller | Persisted state / invariant | Observation / alert | Ledger / NAV settlement | Source symbol | Evidence |
|---|---|---|---|---|---|---|---|---|---|
| REI closure after completed spray | spray_field -> scheduler -> applySprayWorkOrder | Effect data carries REI stamp; `reiUntilTickFromHours` used in planning | `applySprayWorkOrder` in crop-operations.ts, caller in crop-completion.ts | scheduler commits completion | `field.rei.untilTick` | REI status in field read | n/a | application-constraints.ts:1212, crop-operations.ts:965 | source-verified |
| Supervisor override illness/WPS | activation override | `REI_OVERRIDE_MODES` allows `blocked\|supervisor_override` | `reiOverrideConsequence` called by crop-interventions and activation | n/a | illness/WPS consequence persisted | override warning | n/a | foundation-seams.ts:101, application-constraints.ts:1244 | source-verified |
| Drift complaints and standing | spray_field | `driftComplaintRisk` -> `recordNeighbourComplaint` | `applySprayDriftComplaints` called from crop-operations and spray-ticket-terms | `applyCommunityComplaintEvents` called by lifecycle-night | `community.complaints`, standing | alerts + standing band | priced standing multiplier | community.ts:571,516, crop-interventions.ts:242 | source-verified |
| Efficacy/resistance | spray_field | `sprayCoverageEfficacy`, `resistanceFactorAfterSpray` | Live callers in crop-operations and agronomy | Daily agronomy tick | field chemical state invariants | resistance advice via scout_field | yield/quality effect | crop-interventions.ts:214, application-constraints.ts:1527 | source-verified |
| PHI harvest handling | spray_field + harvest | `harvestDay` from pending harvest order in legal context | PHI reason produced by checker | n/a | n/a | block/warning | n/a | work-order-planning.ts:413-426 | source-verified |

## Complete source trace

Completed-spray consequences are real: `applySprayWorkOrder` (crop-operations.ts:965) has a live caller in `crop-completion.ts`, drift complaints flow through `applySprayDriftComplaints` into `applyCommunityComplaintEvents` (called by `finance/lifecycle-night.ts`), and resistance is priced through `resistanceFactorAfterSpray` (agronomy.ts). The supervisor override path is live through `reiOverrideConsequence` (two callers) and `REI_OVERRIDE_MODES` is published by the read tool. The gap is `reiEntryOutcome`, which has no caller (L-03): the entry-outcome consequence is not executed even though the override-consequence branch is.

## Stage findings

- L-03: `reiEntryOutcome` has no live caller; do not credit the entry consequence loop.

## Evidence class note

All rows are **source-verified** against current `src/farmbench` unless a cell says **committed-artifact** or **historical**. No dispatcher probe was run for this audit (**runtime behavior not re-probed**).

Return to [README.md](README.md) · [findings-and-fixes.md](findings-and-fixes.md)
