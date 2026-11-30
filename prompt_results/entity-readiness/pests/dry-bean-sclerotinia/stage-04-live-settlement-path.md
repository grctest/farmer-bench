# Stage 04 — Live settlement path — Dry bean sclerotinia

**Stage verdict:** partially functional. **Entity:** `dry_bean_sclerotinia` on dry_bean, sunflower. **Evidence:** source-verified unless a row says otherwise.

Persona/frame (analytical only, no runtime result): fixed seed **1001**, ruleset `standard`, canonical `buildStartingState` opening scenario, horizon **365 days / one crop year**; a second season is assessed by source arithmetic only. No dispatcher probe, `bun test`, full check chain, or live model provider was run (the prompt permits a probe only with explicit operator authorization, which was not given). Evidence labels: **source-verified** = direct read of current `src/`, `lat.md/`, `README.md`, `CHANGELOG.md`; **committed-artifact** = dated checked-in claim, not proof of today's behaviour; **runtime-probed** = none in this pack; **historical** = predecessor pack retained for finding ids only. Source-derived arithmetic may establish an impossibility; it cannot establish runtime success.

## Complete trace

| Trace field | Current source reality |
|---|---|
| Public tool/action + exact schema | `harvest_field` (field_work, action `harvest`, phase `*`; `fieldId`/`field_id`, optional combine settings/`trafficOverride`). |
| Registration / availability | `field-work.ts:417-438`; closed-window gate `closedWindowBlock` before booking. |
| Handler | `crop-completion-harvest.ts#applyHarvestCompletion`; profile chosen at `:931` and `:1062`; lot built at `:1080-1126`. |
| Engine mutation | Sets `diseaseFactor`/`diseaseGrade` and multiplies `settledValueFactor:1037-1048`; attaches `lot.pestEconomics:1208`. |
| Scheduler/Night caller | Harvest work order completed by the scheduler; nightly pressure written by `agronomy.ts:1453`. |
| Persisted state / invariants | Lot quantity/grade/value and `cropQuality` persisted; `invariants.ts:583-604` guards seedbank/resistance. |
| Observation / alert | Harvest report carries `diseasePressure`/`sprayedProtectant` (`:1157-1161`) and `pestEconomics`. |
| Ledger / NAV settlement | Cash/receivables from lot sale at market outlets; `pestEconomics` is a report record, not a posting. |
| Exact source symbols | `agronomy.ts#advancePestPressure:23` (called at `:512`), `#pestPressureComponents:493`; `crop-zones.ts:1505`; `crop-completion-harvest.ts:885-960,1062-1079`. |

## Evidence matrix

| Claim | Status | Evidence class | Source |
|---|---|---|---|
| `advancePestPressure` has a production caller | PASS | source-verified | agronomy.ts:512 |
| `diseaseInfectionPressure` reaches persisted state | PASS | source-verified | crop-zones.ts:1505 -> agronomy.ts:1453 |
| Harvest branch reaches persisted grade/value | PASS | source-verified | crop-completion-harvest.ts:885-960 |
| `settledPestProfileId` writer exists | FAIL | source-verified | only tests write it; harvest reads crop-completion-harvest.ts:1067 |

## Findings raised by this stage

- **F06 (High)** — Sunflower is advertised as a host but has no live sclerotinia settlement (full entry in `findings-and-fixes.md`).
- **F01 (High)** — `settledPestProfileId` is read but never written in production (full entry in `findings-and-fixes.md`).
- **F08 (Medium)** — Nightly quality floor and harvest disease factor use different loss authorities (full entry in `findings-and-fixes.md`).

## Resolved / now-fixed items relevant to this stage

- **Advisory-helper status corrected (source-verified + committed-artifact).** Prior reports called `pestLossBand`, `pestTreatmentDecision`, `projectResistanceTrajectory` and `economicThresholdPressure` dead advisory helpers. Current source gives them live callers: `pests.ts#pestSettlementEconomics:428` -> `crop-completion-harvest.ts:1075`; `pests.ts#pestObservationAlerts:389` -> `observe-views.ts:2693`; `agronomy.ts#fieldMoaResistance:332`; `wildlife.ts#economicThresholdForSpecies:318`. Only `pestDegreeDayPressure:543` and `pestDailyGrowth:682` remain caller-free. `lat.md/precision-agronomy.md:45-47` and `CHANGELOG.md:5` already state this; treat the prompt's "all five advisory" premise as stale reference, not a source defect.
- **Single profile authority (source-verified).** `pests.ts#profileForCropState:264-311` is used by scouting (`field-work-advisory.ts#pestProfileForCrop:88`), crop zones (`crop-zones.ts:1494`), harvest (`crop-completion-harvest.ts:931,1062`) and agronomy (`agronomy.ts:611`); it excludes `provisional` profiles, honours `susceptibleStages` and uses insertion order as the deterministic tie-break. The former separate insertion-order `.find` scan is gone.

## Entity note

Dry-bean disease: dedicated sclerotinia settlement is live; the sunflower host is advertised but unhandled.

## Renewal (current source)

Renewed 2026-11-30 against current `src/farmbench`; the historical stage analysis above is retained. For **live settlement path**, the current source is partially functional: `engine/pests.ts#PEST_PROFILES/#profileForCropState/#pestAdvisoryPressure/#pestCropValueCentsPerAcre/#pestSettledValueFactor/#pestSettlementEconomics/#pestObservationAlerts`, `engine/crop-completion-harvest.ts:1078-1115`, `engine/agronomy.ts#fieldMoaResistance/#pestPressureComponents`, `engine/application-constraints.ts#sprayDriftDecision`, `engine/beneficials.ts#MIN_SUPPRESSION`. The open item on this stage is V-03/F03 (Degree-day band is advisory-only in the live settlement path). No runtime provider or full test suite was run.
