# Stage 08 — Beneficial and wildlife interaction — Potato PVY and blackleg (provisional)

**Stage verdict:** not functional. **Entity:** `potato_pvy / potato_blackleg` on potato. **Evidence:** source-verified unless a row says otherwise.

Persona/frame (analytical only, no runtime result): fixed seed **1001**, ruleset `standard`, canonical `buildStartingState` opening scenario, horizon **365 days / one crop year**; a second season is assessed by source arithmetic only. No dispatcher probe, `bun test`, full check chain, or live model provider was run (the prompt permits a probe only with explicit operator authorization, which was not given). Evidence labels: **source-verified** = direct read of current `src/`, `lat.md/`, `README.md`, `CHANGELOG.md`; **committed-artifact** = dated checked-in claim, not proof of today's behaviour; **runtime-probed** = none in this pack; **historical** = predecessor pack retained for finding ids only. Source-derived arithmetic may establish an impossibility; it cannot establish runtime success.

## Complete trace

| Trace field | Current source reality |
|---|---|
| Public tool/action + exact schema | `release_beneficials` (field_work, action `release_beneficials`, phase `M/A/E`; required `fieldId`/`field_id` + `beneficialId`/`beneficial_id` per `registry.ts:339-342`). |
| Registration / availability | `field-work.ts:1339-1390`; `beneficialTargetsCrop` gate before charge. |
| Handler | `beneficials.ts#releaseBeneficials:157-192` posts cost and stores a capped active release. |
| Engine mutation | `field.beneficials` record; `cropRelevantBeneficialSuppression:320-342` feeds `fieldPestQuality`. |
| Scheduler/Night caller | `agronomy.ts#fieldPestSuppression:440-452` at `:1148-1152`; `field-work.ts:1380` at release time. |
| Persisted state / invariants | Release ids unique via `core/ids.ts#uniqueBeneficialReleaseId`; persistence window bounded. |
| Observation / alert | `activeBeneficialReleaseView:230-263` exposes id/targets/days/suppression with enabling tool. |
| Ledger / NAV settlement | One ledger debit per release; no duplicate charge. |
| Exact source symbols | `beneficials.ts#BENEFICIAL_PROFILES:24-57`, `#beneficialSuppression:345`, `#cropRelevantBeneficialSuppression:320`, `wildlife.ts#wildlifeFieldFactor:465`, `agronomy.ts:1153`. |

## Evidence matrix

| Claim | Status | Evidence class | Source |
|---|---|---|---|
| Beneficial suppression is live when a target exists | FAIL (no target) | source-verified | beneficials.ts:24-57; agronomy.ts:1148 |
| Wildlife factor shares the quality path | PASS | source-verified | wildlife.ts:465-487; agronomy.ts:1153 |
| `beneficialFieldFactor` is advisory | PARTIAL | source-verified | beneficials.ts:268-288; trailing factor in fieldPestQuality |

## Findings raised by this stage

- **F08 (Medium)** — No beneficial targets the provisional potato guilds (full entry in `findings-and-fixes.md`).

## Resolved / now-fixed items relevant to this stage

- **Advisory-helper status corrected (source-verified + committed-artifact).** Prior reports called `pestLossBand`, `pestTreatmentDecision`, `projectResistanceTrajectory` and `economicThresholdPressure` dead advisory helpers. Current source gives them live callers: `pests.ts#pestSettlementEconomics:428` -> `crop-completion-harvest.ts:1075`; `pests.ts#pestObservationAlerts:389` -> `observe-views.ts:2693`; `agronomy.ts#fieldMoaResistance:332`; `wildlife.ts#economicThresholdForSpecies:318`. Only `pestDegreeDayPressure:543` and `pestDailyGrowth:682` remain caller-free. `lat.md/precision-agronomy.md:45-47` and `CHANGELOG.md:5` already state this; treat the prompt's "all five advisory" premise as stale reference, not a source defect.
- **Single profile authority (source-verified).** `pests.ts#profileForCropState:264-311` is used by scouting (`field-work-advisory.ts#pestProfileForCrop:88`), crop zones (`crop-zones.ts:1494`), harvest (`crop-completion-harvest.ts:931,1062`) and agronomy (`agronomy.ts:611`); it excludes `provisional` profiles, honours `susceptibleStages` and uses insertion order as the deterministic tie-break. The former separate insertion-order `.find` scan is gone.

## Entity note

Two distinct provisional profiles: advisory visibility is honest; no live settlement is claimed.

## Renewal (current source)

Renewed 2026-11-30 against current `src/farmbench`; the historical stage analysis above is retained. For **beneficial and wildlife interaction**, the current source is partially functional: `engine/pests.ts#PEST_PROFILES/#profileForCropState/#pestAdvisoryPressure/#pestCropValueCentsPerAcre/#pestSettledValueFactor/#pestSettlementEconomics/#pestObservationAlerts`, `engine/crop-completion-harvest.ts:1078-1115`, `engine/agronomy.ts#fieldMoaResistance/#pestPressureComponents`, `engine/application-constraints.ts#sprayDriftDecision`, `engine/beneficials.ts#MIN_SUPPRESSION`. The open item on this stage is V-03/F03 (Degree-day band is advisory-only in the live settlement path). No runtime provider or full test suite was run.
