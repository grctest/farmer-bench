# Stage 02 — Pressure and infection model — Fusarium head blight

**Stage verdict:** fully functional. **Entity:** `fusarium_head_blight` on winter_wheat, barley. **Evidence:** source-verified unless a row says otherwise.

Persona/frame (analytical only, no runtime result): fixed seed **1001**, ruleset `standard`, canonical `buildStartingState` opening scenario, horizon **365 days / one crop year**; a second season is assessed by source arithmetic only. No dispatcher probe, `bun test`, full check chain, or live model provider was run (the prompt permits a probe only with explicit operator authorization, which was not given). Evidence labels: **source-verified** = direct read of current `src/`, `lat.md/`, `README.md`, `CHANGELOG.md`; **committed-artifact** = dated checked-in claim, not proof of today's behaviour; **runtime-probed** = none in this pack; **historical** = predecessor pack retained for finding ids only. Source-derived arithmetic may establish an impossibility; it cannot establish runtime success.

## Complete trace

| Trace field | Current source reality |
|---|---|
| Public tool/action + exact schema | `scout_field` read; `get_field_status`/observation tail carry persisted `infectionPressure` and `leafWetnessHours` (`observe-views.ts:1789-1791`). |
| Registration / availability | Read tools are phase `*`; nightly writer runs from `agronomy.ts#advanceAgronomy` on every field. |
| Handler | `crop-zones.ts#cropWeatherStress:1480-1527` -> `diseaseInfectionPressure` (`:1505`); `agronomy.ts#pestPressureComponents:493-554` -> `advancePestPressure:512`. |
| Engine mutation | Persists `infectionPressure`/`leafWetnessHours` on `cropStand` (`agronomy.ts:1453-1455`); `advancePestPressure` clamps weeds/insects/disease to 0..1 (`pests.ts:23-52`). |
| Scheduler/Night caller | `agronomy.ts#advanceAgronomy` (night tick) computes zone stress before the field update. |
| Persisted state / invariants | `cropStand.infectionPressure`, `cropStand.leafWetnessHours`; `invariants.ts` bounds optional zone pest levels. |
| Observation / alert | `observe-alerts.ts:1060-1067` raises `crop:infection` at >=0.5; `pests.ts#pestObservationAlerts:352-404` names the economic threshold. |
| Ledger / NAV settlement | No cash at the pressure stage; the persisted value feeds harvest value/grade downstream. |
| Exact source symbols | `pests.ts#pestDegreeDaysForDay:445`, `#leafWetnessHours:473`, `#diseaseInfectionPressure:504`, `#pestDegreeDayPressure:543`, `#pestDailyGrowth:682`, `crop-zones.ts:1491-1515`, `agronomy.ts:493-554`. |

## Evidence matrix

| Claim | Status | Evidence class | Source |
|---|---|---|---|
| Pressure math is seeded and bounded | PASS | source-verified | pests.ts:23-52,445-540 |
| Rain/dew wetness formulas match published math | PASS | source-verified | pests.ts#leafWetnessHours:473-498 |
| Degree-day band consulted by live pressure | PARTIAL | source-verified | pests.ts:543/682 dead; agronomy.ts:515-529 fixed growth |

## Findings raised by this stage

- **F06 (Medium)** — Two different leaf-wetness mappings for the same head-blight profile (full entry in `findings-and-fixes.md`).
- **F03 (Medium)** — Degree-day band is advisory-only; fixed growth terms remain live (full entry in `findings-and-fixes.md`).

## Resolved / now-fixed items relevant to this stage

- **Advisory-helper status corrected (source-verified + committed-artifact).** Prior reports called `pestLossBand`, `pestTreatmentDecision`, `projectResistanceTrajectory` and `economicThresholdPressure` dead advisory helpers. Current source gives them live callers: `pests.ts#pestSettlementEconomics:428` -> `crop-completion-harvest.ts:1075`; `pests.ts#pestObservationAlerts:389` -> `observe-views.ts:2693`; `agronomy.ts#fieldMoaResistance:332`; `wildlife.ts#economicThresholdForSpecies:318`. Only `pestDegreeDayPressure:543` and `pestDailyGrowth:682` remain caller-free. `lat.md/precision-agronomy.md:45-47` and `CHANGELOG.md:5` already state this; treat the prompt's "all five advisory" premise as stale reference, not a source defect.
- **Single profile authority (source-verified).** `pests.ts#profileForCropState:264-311` is used by scouting (`field-work-advisory.ts#pestProfileForCrop:88`), crop zones (`crop-zones.ts:1494`), harvest (`crop-completion-harvest.ts:931,1062`) and agronomy (`agronomy.ts:611`); it excludes `provisional` profiles, honours `susceptibleStages` and uses insertion order as the deterministic tie-break. The former separate insertion-order `.find` scan is gone.

## Entity note

Small-grain disease: dedicated fungicide-timing, DON rejection and mycotoxin grading are live.

## Renewal (current source)

Renewed 2026-11-30 against current `src/farmbench`; the historical stage analysis above is retained. For **pressure infection**, the current source is partially functional: `engine/pests.ts#PEST_PROFILES/#profileForCropState/#pestAdvisoryPressure/#pestCropValueCentsPerAcre/#pestSettledValueFactor/#pestSettlementEconomics/#pestObservationAlerts`, `engine/crop-completion-harvest.ts:1078-1115`, `engine/agronomy.ts#fieldMoaResistance/#pestPressureComponents`, `engine/application-constraints.ts#sprayDriftDecision`, `engine/beneficials.ts#MIN_SUPPRESSION`. The open item on this stage is V-03/F03 (Degree-day band is advisory-only in the live settlement path). No runtime provider or full test suite was run.
