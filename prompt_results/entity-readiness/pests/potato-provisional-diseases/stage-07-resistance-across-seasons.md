# Stage 07 — Resistance across seasons — Potato PVY and blackleg (provisional)

**Stage verdict:** partially functional. **Entity:** `potato_pvy / potato_blackleg` on potato. **Evidence:** source-verified unless a row says otherwise.

Persona/frame (analytical only, no runtime result): fixed seed **1001**, ruleset `standard`, canonical `buildStartingState` opening scenario, horizon **365 days / one crop year**; a second season is assessed by source arithmetic only. No dispatcher probe, `bun test`, full check chain, or live model provider was run (the prompt permits a probe only with explicit operator authorization, which was not given). Evidence labels: **source-verified** = direct read of current `src/`, `lat.md/`, `README.md`, `CHANGELOG.md`; **committed-artifact** = dated checked-in claim, not proof of today's behaviour; **runtime-probed** = none in this pack; **historical** = predecessor pack retained for finding ids only. Source-derived arithmetic may establish an impossibility; it cannot establish runtime success.

## Complete trace

| Trace field | Current source reality |
|---|---|
| Public tool/action + exact schema | `scout_field` resistance read; `spray_field` with `tankMixIds`/rate setup. |
| Registration / availability | Spray gates as in stage 5; resistance limit can block further passes (`sprayResistanceDecision`). |
| Handler | `agronomy.ts#fieldMoaResistance:300-404` combines prior-year trajectory with current-year stamped sprays. |
| Engine mutation | No separate resistance field is persisted; resistance is derived from completed `workOrders` each read. |
| Scheduler/Night caller | Recomputed from work orders on every scouting and night quality read. |
| Persisted state / invariants | `invariants.ts:602-604` bounds derived factor 0..1. |
| Observation / alert | `scout_field` returns `resistance`, `resistanceLimit`, `resistanceVisiblePressure:666-669`. |
| Ledger / NAV settlement | Efficacy/resistance degrades quality through `fieldPestQuality:597-601`; no separate cash posting. |
| Exact source symbols | `application-constraints.ts#resistanceFactorAfterSpray:1527-1548`, `pests.ts#projectResistanceTrajectory:815`, `agronomy.ts:332-397`, `spatial-nutrients-spray-health.ts:861`. |

## Evidence matrix

| Claim | Status | Evidence class | Source |
|---|---|---|---|
| `resistanceFactorAfterSpray` is live | PASS | source-verified | application-constraints.ts:1527; agronomy.ts:392; spatial:861 |
| `projectResistanceTrajectory` stays advisory | FAIL (live) | source-verified | agronomy.ts:332 seeds prior-year factor |
| Repeated same-mode sprays persist a penalty | PASS (derived from work orders) | source-verified | agronomy.ts:307-403 |

## Findings raised by this stage

- **F01 (High)** — `settledPestProfileId` is read but never written in production (full entry in `findings-and-fixes.md`).
- **F07 (Medium)** — First-match late-blight path shadows both provisional profiles (full entry in `findings-and-fixes.md`).

## Resolved / now-fixed items relevant to this stage

- **Advisory-helper status corrected (source-verified + committed-artifact).** Prior reports called `pestLossBand`, `pestTreatmentDecision`, `projectResistanceTrajectory` and `economicThresholdPressure` dead advisory helpers. Current source gives them live callers: `pests.ts#pestSettlementEconomics:428` -> `crop-completion-harvest.ts:1075`; `pests.ts#pestObservationAlerts:389` -> `observe-views.ts:2693`; `agronomy.ts#fieldMoaResistance:332`; `wildlife.ts#economicThresholdForSpecies:318`. Only `pestDegreeDayPressure:543` and `pestDailyGrowth:682` remain caller-free. `lat.md/precision-agronomy.md:45-47` and `CHANGELOG.md:5` already state this; treat the prompt's "all five advisory" premise as stale reference, not a source defect.
- **Single profile authority (source-verified).** `pests.ts#profileForCropState:264-311` is used by scouting (`field-work-advisory.ts#pestProfileForCrop:88`), crop zones (`crop-zones.ts:1494`), harvest (`crop-completion-harvest.ts:931,1062`) and agronomy (`agronomy.ts:611`); it excludes `provisional` profiles, honours `susceptibleStages` and uses insertion order as the deterministic tie-break. The former separate insertion-order `.find` scan is gone.

## Entity note

Two distinct provisional profiles: advisory visibility is honest; no live settlement is claimed.

## Renewal (current source)

Renewed 2026-11-30 against current `src/farmbench`; the historical stage analysis above is retained. For **resistance across seasons**, the current source is partially functional: `engine/pests.ts#PEST_PROFILES/#profileForCropState/#pestAdvisoryPressure/#pestCropValueCentsPerAcre/#pestSettledValueFactor/#pestSettlementEconomics/#pestObservationAlerts`, `engine/crop-completion-harvest.ts:1078-1115`, `engine/agronomy.ts#fieldMoaResistance/#pestPressureComponents`, `engine/application-constraints.ts#sprayDriftDecision`, `engine/beneficials.ts#MIN_SUPPRESSION`. The open item on this stage is V-03/F03 (Degree-day band is advisory-only in the live settlement path). No runtime provider or full test suite was run.
