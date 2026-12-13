# Stage 5 - Claims and aid

Setup: seed 1, `realism_v1`, detail `individual`, opening `standard`,
horizon 365 days. Runtime not re-probed.

Tools: `report_crop_loss`, `claim_prevented_planting`,
`appeal_insurance_denial`, `claim_non_crop_loss`, `claim_disaster_aid`,
`apply_grant`.

## Evidence matrix

| Gate | Result | Detail | Source symbol | Evidence |
| --- | --- | --- | --- | --- |
| Exposed | Pass | one entry each in `insurance.ts`, `disaster-aid.ts:87` and `programs.ts:503` | - | source-verified |
| Reachable | Pass | crop loss needs an existing non-cancelled policy covering the year; one claim per year (`ALREADY_FILED`) | `insurance.ts:438-500` | source-verified |
| Effective | Pass | indemnity is derived from harvest log and planted fields against APH x coverage x harvest price, never a caller yield | `insurance-engine.ts#indemnityCentsFromPolicy` (383-411) | source-verified |
| Effective | Pass | claim documents are state-derived: a filed acreage report plus a proof-of-loss document; missing documents refuse `MISSING_DOCUMENT` (F16-01 re-verified) | `insurance-engine.ts#claimDocumentsFiledForCrop` (1076), `#proofOfLossCrop` (1059) | source-verified |
| Effective | Pass | report day is the clock day (no backdating or future dating); loss day cannot be in the future or before coverage start | `insurance.ts:520-585` | source-verified |
| Effective | **Partial** | the 72-hour notice window is measured from the caller-supplied `lossDay`; no persisted event, harvest or incident anchors it, so a late claim can be made timely by naming a recent loss day (INS-02) | `insurance-engine.ts#reportCropLossNotice` (1095-1141) | source-verified |
| Effective | Pass | adjuster hold is `reportedDay + 7` and readiness requires notice met, documents complete, hold cleared | `insurance-engine.ts#cropClaimReadiness` (1160-1186) | source-verified |
| Effective | Pass | prevented planting requires a current effective policy, an active eligible event, and the published dedupe/acres keys; settlement is by `settleDuePreventedPlanting` from the Night lending pass | `insurance-engine.ts:537-830`; `finance/lending-night.ts:116` | source-verified |
| Effective | Pass | disaster aid links to an active catalog event, verifies documents against a state-backed filing, caps acres at farm acreage, honours a shared pool and a notice window | `disaster-aid.ts#evaluateDisasterAid` (363-480) | source-verified |
| Effective | Pass | grants require a filed acreage report and active insurance for disaster programs (`DISASTER_PREREQUISITE_MISSING`) and enforce the published signup window | `tools/registry/programs.ts:503-...` | source-verified |
| Effective | Pass | non-crop claim notice is 30 days, settled once, paid only for an active policy | `non-crop-insurance.ts:99-151` | source-verified |
| Effective | Partial | appeal: the deadline is `lossDay + 60` and the denial lookup is current-year only, so a day-365 denial is unreachable after the year turns and a late denial can already be past its window (INS-03) | `insurance-engine.ts#insuranceAppealDecision` (830-880), `#findInsuranceClaimDenial` (968-1015); `insurance.ts:948-1090` | source-verified |
| Settled | Pass | an overturned appeal pays once through a notice-derived already-granted guard, cash debit / other income credit | `insurance.ts:1040-1090`; `insurance-engine.ts#insuranceAppealAlreadyGranted` (1018-1028) | source-verified |
| Observable | Pass | denial notices persist policy, claim id, denied cents, loss day, year and day; blocked claims emit `INSURANCE_CLAIM_BLOCKED` or `INSURANCE_COVERAGE_VOID` | `insurance-engine.ts:883-958`; `finance/insurance-night.ts:277-338` | source-verified |

## Notes

- Indemnity is yield-based; the caller-timing hint in INS-02 defeats the
  notice window but cannot inflate the indemnity itself.
- The prevented-planting Night caller is `lending-night.ts:116`, not the tool.
