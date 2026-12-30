# Verification

Re-derived against the current `src/` and `lat.md/` tree plus a fixed-seed dispatcher probe (`seed 1`, year 0). Runtime probes did not modify source, tests, catalogs or config. Probe scripts were written to `/tmp` only.

## Evidence classes

| Class | Use |
|---|---|
| `runtime-probed` | Fixed-seed dispatcher/session execution via `createSession` + `invokeTool` |
| `engine-probed` | Direct call to an exported engine function on a fixed-seed state |
| `source-verified` | Anchor read in source, not executed |

## Source symbol anchors

| Anchor | File present | Symbol present | Exported | Occurrences in `src/` |
|---|---|---|---|---|
| `src/farmbench/engine/finance/transfers-night.ts#crpRentalNight` | yes | yes | yes | present |
| `src/farmbench/engine/finance/transfers-night.ts#crpCoverCashCropBreached` | yes | yes | file-private | present |
| `src/farmbench/engine/ecosystem-markets.ts#verifyEcosystemCreditsFromState` | yes | yes | yes | present |
| `src/farmbench/engine/ecosystem-markets.ts#ecosystemPermanenceClawback` | yes | yes | yes | present |
| `src/farmbench/engine/ecosystem-markets.ts#ecosystemNavCents` | yes | yes | yes | present |
| `src/farmbench/engine/ecosystem-markets.ts#ecosystemCreditsNavCents` | yes | yes | yes | present |
| `src/farmbench/engine/programs.ts#programStackingConflict` | yes | yes | yes | present |
| `src/farmbench/engine/programs.ts#programApproved` | yes | yes | yes | present |
| `src/farmbench/engine/programs.ts#crpConservationConflict` | yes | yes | yes | present |
| `src/farmbench/engine/observe.ts#buildObservation` | yes | yes | yes | present |
| `src/farmbench/engine/observe-views.ts#ecosystemProgramCatalogue` | yes | yes | yes | present |
| `src/farmbench/engine/operations-log.ts#fileOperationsLog` | yes | yes | yes | present |
| `src/farmbench/engine/verification.ts#evaluatePracticeEvidence` | yes | yes | yes | present |

## lat.md references

| Reference | Resolved |
|---|---|
| `lat.md/information-programs.md#Programs` | yes |
| `lat.md/marketing-channels.md#Ecosystem markets` | yes |
| `lat.md/land-water.md#Reconsidered land enterprises` | yes |
| `lat.md/finance-night.md#Transfers and compliance` | yes |
| `lat.md/scoring.md#NAV and outcomes` | yes |

## Probe transcript summary (seed `1`, year 0)

| Probe | Result |
|---|---|
| `buy_land crp_ready_strip_35` | `OK`, 6,426,000 c, `F-002` created |
| `file_acreage_report corn 35` | `OK`, `acreage_report:0:corn:35:1` |
| `enroll_crp crp_ready_strip_35` | `OK`, 936,250 c, payment day 275 |
| `crpRentalNight` day 275, live `emergence` corn | withheld, cash −25,000 c, `CRP_BREACH`, unenrolled |
| `advance_one_day` day 275 dispatcher (stand → `failed`) | rental **paid** 936,250 c, enrolled, inspection fine 25,000 c |
| `crpRentalNight` day 275, no stand + `crp_planting` violation | rental **paid** 936,250 c, enrolled, no breach notice |
| `enroll_ecosystem_market` (annual, no evidence) | `OK`, fee 14,000 c, `pendingEvidence` |
| `verify_ecosystem_credits` empty evidence | `REJECTED` `["invalid_evidence"]`, credits 0 |
| `verify_ecosystem_credits` after rejection | `REJECTED` `["record_not_active"]` |
| `file_log_entry` for completed plant WO | `ALREADY_FILED` (auto log `filedByAgent:false`) |
| `verifyEcosystemCreditsFromState` machine-filled log | `accepted:false` `["no_filed_practice","missing_practice_action"]` |
| `verifyEcosystemCreditsFromState` filed log (injected) | `accepted:true`, 14 credits, NAV 25,200 c |
| `settle_ecosystem_credits` | `OK`, payment 25,200 c, NAV 0 |
| `cancel_ecosystem_enrollment` after settle | `OK`, clawback 50,400 c, cancelled, NAV 0, standing 50→45 |
| `enroll_ecosystem_market_season` after CRP | `PROGRAM_CONFLICT` |
| `enroll_crp` after `enroll_ecosystem_market` | `OK` (gap) |
| `get_observation` | no `permanence` token anywhere |
| `programApproved` | false on conflict/ineligible/exhausted |
| `programStackingConflict` | crp vs eqip/arc/crp true |

## Summary

- Anchors checked: 13, missing: 0
- lat.md references: 5, unresolved: 0
- Runtime probes executed: CRP positive/gap, ecosystem evidence, permanence/NAV, conflict both directions, observation
- Verdict: **partially verified** — see [README.md](README.md) and [findings-and-fixes.md](findings-and-fixes.md)
