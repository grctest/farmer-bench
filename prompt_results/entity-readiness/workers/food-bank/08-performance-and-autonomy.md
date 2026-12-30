# 08 — Performance, coaching and autonomy

**Scope.** Can the agent see standing, the donation record and a next enabling
action? Is the food bank's accept/refuse/cap simulated rather than a rubber
stamp? Does a failed unsafe donation leave standing untouched?

**Stage verdict: Partially functional** (source-verified; FB-L4).

## Trace

| Element | Exact source |
|---|---|
| Standing visibility | `get_community` → `communityReport` (band, standing, pricedStanding, donatedPoints); `get_reputation('neighbour:neighbour-foodbank')` |
| Donation record visibility | `get_community.donations` (full array); `buildObservation.externalities.neighbours[].donationHistory` (last 8) and `community.donationCount` / `intakeRemainingUnits` |
| Intake visibility | `communityReport.intake`, `communityObservationBlock.intakeRemainingUnits` |
| Rules visibility | `donationRules: { kinds: ['food_bank','town'], townMaxDistanceKm: 5 }` in `get_community` and observation |
| Next enabling action | `donate` returns `enablingTool` on refusals (e.g. `end_day`, `record_chain_audit`, `sample_lot`, `get_food_safety_status`); no observe alert/opportunity names `donate` (FB-L4) |
| Autonomy (not a rubber stamp) | kind allowlist, town distance cap, M/A/E windows, 1,000-unit daily cap, replay guard, safety gates, quality refusal (when fixed), lien/graded gates |
| Failed-unsafe leaves standing untouched | refusals return the original state before `commitDonation` |

## Evidence matrix

| Claim | Class |
|---|---|
| Standing, donations, intake and donation rules are observable | source-verified |
| Refusals carry an enabling tool | source-verified |
| No observation alert/opportunity points at `donate` | source-verified (FB-L4) |
| Food bank behaviour is conditional, not a rubber stamp | source-verified |
| Runtime autonomy over a season | not re-probed |

## Findings

FB-L4 (coaching gap), FB-L5 (gain reporting).
