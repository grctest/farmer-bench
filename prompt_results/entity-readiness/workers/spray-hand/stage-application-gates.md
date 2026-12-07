# Stages 9, 10 and 11 — Label/PHI/REI/plant-back/buffer, drift/neighbours/pollinators, rinsate/calibration

## Verdict
- Stage 9 (label/PHI/REI/plant-back/buffer): **Fully functional** at the source level.
- Stage 10 (drift/neighbours/pollinators): **Partially functional**.
- Stage 11 (rinsate/changeover/calibration/hygiene): **Partially functional**.

## Evidence matrix
| Stage | Public tool / schema | Registration / availability | Handler | Engine mutation | Night / scheduler | Persisted state | Observation / alert | Ledger / NAV | Exact symbol | Evidence |
|---|---|---|---|---|---|---|---|---|---|---|
| 9 | `spray_field` | label policy | `checkApplicationLabel`, `applicationViolationReasons` | refuse/allow | work window | field spray history | `LABEL_VIOLATION` reasons | chemical cost | `application-constraints.ts:521,1487` | source-verified |
| 9 | harvest/entry | `harvestAllowed`, `reentryAllowed`, `reiEntryBlocked` | dispatch | blocks harvest/entry | scheduler | `reiUntilTick` | block code | — | `application-constraints.ts:315,325,1378` | source-verified |
| 9 | plant-back | `plantBackMet`, `carryoverPlantBackMet` | planting | blocks planting | scheduler | field history | `PLANT_BACK` | — | `application-constraints.ts:418,440` | source-verified |
| 10 | drift risk | `driftComplaintRisk`, `neighbourIsDriftExposed` | community | risk score | Night causal signals | neighbour state | `COMPLAINT_DRIFT` | terms multiplier | `community.ts:743,680` | source-verified |
| 10 | complaint chain | `recordDriftComplaintAtMagnitude` → `recordNeighbourComplaint` → `adjustNeighbourStanding` | community | standing debit, complaint count | Night | `neighbours[].standing/complaints` | notice | `communityStandingMultiplier` | `community.ts:861,625,570` | source-verified |
| 10 | pollinator | `pollinatorAllowed` | label engine | refuses `POLLINATOR` | — | bloom/foraging | `POLLINATOR` | — | `application-constraints.ts:448` | source-verified |
| 11 | sprayer setup | `sprayerCoverageFactor`, `sprayerSetupOutOfBounds`, `appliedRateLbPerAcre` | spray handler | coverage/rate factor | — | setup input | out-of-bounds | rate effect | `application-constraints.ts:485,1236,1279` | source-verified |
| 11 | tank mix | `firstTankMixConflict` | spray handler | conflict code | — | tank ids | conflict | — | `application-constraints.ts:1352` | source-verified |

## Trace
Every label limit in `ProductLabel` has a matching check in `checkApplicationLabel`, and
`applicationViolationReasons` returns the complete set. PHI gates harvest, REI gates entry via
`reiEntryBlocked`/`reiUntilTickFromHours`, plant-back gates the next crop, and buffer gates the
setback (`application-constraints.ts:521-649`). A supervisor REI override carries a concrete
illness consequence (`reiOverrideConsequence`, `application-constraints.ts:1422`). Drift is a
continuous risk which becomes a persisted complaint chain that lowers neighbour standing and the
buyer-terms multiplier in one transition (`community.ts:827-896`).

## Limits
- Pollinator coordination is label-driven (`bloomRestricted` + foraging); I did not trace an
  explicit beekeeper-notification-before-spray tool. Marked Partial.
- Calibration/hygiene is modelled as a setup/coverage factor and tank-mix conflict; I did not find
  a persisted per-machine "calibration state" or "cleanout record" on the work order. The
  prompt's claimed persisted calibration record is therefore not verified. Marked Partial.
