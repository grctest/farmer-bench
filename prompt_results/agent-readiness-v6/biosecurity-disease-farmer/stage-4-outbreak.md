# Stage 4 - Outbreak

Goal: seeded infection -> severity/quarantine/mortality -> report -> standstill order; a live outbreak distinct from a caller-created order.

## Fixed setup

Seed `1`, `realism_v1`, canonical opening, 365 days. No probe run: runtime not re-probed.

## Evidence matrix

| Gate | Public surface | Engine | Effect | Class |
|---|---|---|---|---|
| Natural infection draw | Night tick (no tool needed) | `src/farmbench/engine/livestock-disease.ts#advanceHerdDisease` (`:188-358`) | `annualRisk = 0.02 * housingRisk * (0.5+density) * (1-vaccinationCoverage) * programmeMultiplier * max(1,introductionMultiplier)` (`:288-294`), converted to a daily hazard (`:295`), drawn on the `livestock` stream (`:296-302`) | source-verified |
| Pathogen set | - | `#HERD_PATHOGENS` (`:15-20`) plus dairy-only `high_path_ai` (`DAIRY_ADDED_PATHOGENS`, `:28`) through `pathogensForHerd` (`:72-76`) | respiratory, enteric, mastitis, lameness; dairy adds HPAI | source-verified |
| Infection stamps quarantine | - | `:341-350` | severity 0.3, 14 days, `quarantined: true`, seeded prevalence `100/head` | source-verified |
| Quarantine blocks sale | all outlets | `#herdQuarantined` (`:183-185`) read by `livestockSaleGate` (`livestock-sale-gate.ts:536-545`) | `QUARANTINE_BLOCK` | source-verified |
| Disease ages and clears | - | `:211-272` | days remaining decrement, severity decays 0.01/day to 0.1, prevalence grows by incidence and decays 10%; disease is deleted at zero days | source-verified |
| Per-head SEIR | - | `src/farmbench/engine/livestock-cohorts.ts#advanceAnimalsSeir` (`:542-610`) called by `src/farmbench/engine/livestock-detail-tick.ts:336-384` | pen-scoped pressure, addressed draws, healthy->exposed->infected->dead/recovered; treated animals divert; no cross-pen leak | source-verified |
| SEIR is the prevalence authority | - | `src/farmbench/engine/livestock-tick.ts:1152-1176` | pen prevalence replaces (never adds to) the aggregate value; `quarantined:false` when only SEIR prevalence exists | source-verified |
| Within-herd mortality | - | `livestock-tick.ts#withinHerdMortalityFor` (`:171`) applied at `:1180-1186`; disease density mortality at `:1218-1226` | capped nightly share settled through `settleMortality` | source-verified |
| Report a disease | `manage_livestock action=report_disease` (aliases `reportable_disease`, `disease_order`) | `registry-livestock-followups.ts#reportDiseaseFollowup` (`:398-514`); `src/farmbench/engine/livestock-reportable.ts#orderStandstill` (`:201-269`) | sets `HerdDiseaseState` with calibrated standstill, quarantine and optional zone radii; emits `STANDSTILL_ORDER` and a chain-audit row | source-verified |
| Reportable closed set | - | `#REPORTABLE_PATHOGENS` (`livestock-reportable.ts:17-28`) plus natural notifiable classification (`:33-43`, `:59-76`) | unknown pathogen returns `VALIDATION_ERROR` with the published list (`registry-livestock-followups.ts:450-461`) | source-verified |
| Calibrated standstill | - | `standstillDaysFor` (`:78-82`): 30 days, swine uses `CALIBRATED_DISEASE_RESPONSE.asfSwine.traceBackLockDays` | caller `standstillDays`/`severity` echoed as ignored for reportables (`:431-437`, `:205-207`) | source-verified |
| Caller severity cannot shorten | - | `orderStandstill` (`:228-233`) | HPAI severity is calibrated; other reportables ignore caller severity | source-verified |
| Live outbreak distinguished | - | `reportDiseaseFollowup` (`:407`, `:509-511`) reports `source: live_outbreak` and the persisted severity when `herd.disease.pathogen === pathogen` | readout only; order is the same | source-verified |
| HPAI evidence gate | - | `reportDiseaseFollowup` (`:408-429`) | HPAI refused unless a live outbreak or an `evidenceArtifactId` is supplied | source-verified |
| Other reportables evidence gate | - | same code: the gate is `calibratedHpai` only | FMD/TB/brucellosis/anthrax/scrapie/BSE/ASF/PRRS/respiratory can be ordered on a healthy herd with no evidence (F-BD-01) | source-verified |
| Dairy HPAI milk hold | - | `applyDairyHpaiMilkHold` (`livestock-reportable.ts:164-173`), `dairyHpaiMilkHoldTicks` (`:159-161`) | `milkHoldUntilTick` blocks milk sale (`registry-livestock-sales.ts:400-421`) | source-verified |
| Neighbour pressure | - | `#neighbourIntroductionMultiplier` (`:413-444`), clamped by `introductionMultiplier` max(1,..) and the tick's overall min(.., 2) (`livestock-tick.ts:1121-1134`) | an outbreak next door is a deterministic, bounded exposure route | source-verified |

## Trace

Night -> `advanceHerdForTick` -> `advanceHerdDisease` -> persisted `HerdState.disease` -> `advanceHerdDetail` SEIR (per-head table) -> `penSeirPrevalencePct` -> aggregate prevalence replaced -> mortality/health penalties -> `deriveClinicalSick` (`livestock-tick.ts:1725`) -> `HerdState.clinicalSick` -> sale gate. Report -> `orderStandstill` -> `HerdState.disease` + notice + chain audit -> sale/depopulation gates read the same persisted state.

The caller-created order is durable truth once written, but it is not evidence of an outbreak: `orderStandstill` writes it from a string, and only HPAI checks `fromLiveOutbreak` or an evidence artifact. A report of a natural notifiable pathogen (`mastitis`, `enteric`, `lameness`) is also accepted and keeps caller-supplied days/severity.

## Verdict

Functional with a caller-trust gap (source-verified). Seeded infection, quarantine, per-head SEIR and mortality are live; the reportable order path accepts caller-declared pathogens and can unlock indemnity without state evidence (Medium).
