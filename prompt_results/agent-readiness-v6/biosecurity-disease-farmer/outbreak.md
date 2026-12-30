# Stage 4 — Outbreak

Question: do Night disease passes advance seeded infection and mortality, and
does reporting a disease issue a real, state-owned standstill?

## Stage verdict

**Partially functional (source-verified)** — the outbreak engine, SEIR detail
and standstill writer are live and readable, but any reportable pathogen except
HPAI can be declared on a healthy herd and then used to unlock the depopulation
indemnity (BD-2). No runtime probe was run.

## Gate matrix

| Gate | Result | Evidence |
|---|---|---|
| Exposed | yes — `manage_livestock` `report_disease` / `reportable_disease` / `disease_order` / `standstill_status` | `registry-livestock-followups.ts:1604-1608` |
| Reachable | yes — action requires a live herd; `M/A/E` | `livestock.ts:137-138` |
| Executed | yes — `reportDiseaseFollowup` → `orderStandstill` writes `herd.disease`; `advanceHerdForTick` runs `advanceHerdDisease` at Night with `poultryHpaiDrawEnabled: true` | `followups.ts:401,461`; `livestock-tick.ts:1142-1168` |
| Effective | partial — live outbreak standstill, quarantine and control zones persist and block; the caller can also create a reportable disease with no live outbreak (BD-2) | `livestock-reportable.ts:275-357`; `followups.ts:428-445` |
| Observable & recoverable | yes — `STANDSTILL_ORDER` / `HERD_INFECTION` / `HERD_PREVALENCE` notices; `standstill_status` reads the persisted order; `get_herd_status` publishes `outbreak` | `followups.ts:489`; `livestock-tick.ts:1173`; `observe-alerts.ts:5382` |
| Settled & durable | yes — `daysRemaining` decrements on Night and clears the `disease` record at zero; control zones persist on `extendedSystems.diseaseControlZones` | `livestock-disease.ts:247-278`; `livestock-reportable.ts:164` |
| Repeatable | partial — a caller can re-report to reset the 30-day timer at will (same BD-2 root cause) | `orderStandstill` always overwrites `disease` |

## Traces

### `advanceHerdDisease` (Night)

| Field | Value |
|---|---|
| Caller | `advanceHerdForTick` (`livestock-tick.ts:1142`) on the Night phase; `poultryHpaiDrawEnabled: true` (`:1167`) |
| Inputs | `densityRatio` from `head / HERD_HOUSING_CAPS`, `ranging`, `sharedWater`, `currentTick`, `introductionMultiplier = min(2, predationIntroductionMultiplier × neighbourIntroductionMultiplier)` |
| Math | `annualRisk = 0.02 * housingRisk * (0.5+density) * (1-vaccinationCoverage) * programmeMultiplier * max(1, introductionMultiplier)`; `dailyRisk = 1-(1-annualRisk)^(1/365)` (`livestock-disease.ts:334-346`) |
| Infection | sets `disease = {pathogen, severity:0.3, daysRemaining:14, quarantined:true, withinHerdPrevalencePct: 100/head}`; emits `HERD_INFECTION` (`livestock-tick.ts:1171`) |
| Poultry HPAI | extra `POULTRY_HPAI_ANNUAL_RISK = 0.001` draw behind the flag; sets 30 days, control zone, severity 1 when `CALIBRATED_DISEASE_RESPONSE.poultryHpai.depopulate` (`livestock-disease.ts:348-390`) |
| Recovery | `daysRemaining <= 0` deletes the `disease` record (`livestock-disease.ts:272-276`) |
| Mortality | `withinHerdMortalityFor` capped at 0.0005/night (`livestock-tick.ts:164`) |
| Evidence class | source-verified |

### Per-head SEIR (`advanceHerdDetail` / `advanceAnimalsSeir`)

| Field | Value |
|---|---|
| Driver | `advanceHerdDetail` (`livestock-detail-tick.ts:219`) on the same night tick path (`livestock-tick.ts:1934`) |
| State transitions | healthy→exposed→infected→recovered; `progress < 0.02` → dead; treated → recovered (`livestock-cohorts.ts:550-618`) |
| Pen scope | `penPressure` is per cohort; only affected pens get 0.3 pressure; a new herd infection seeds the first pen at 0.9 (`livestock-detail-tick.ts:352-372`) — no cross-pen leak |
| Determinism | `headDraw` on `herd.individual`, sorted by animal id (`livestock-cohorts.ts:554`) |
| Authority | `penSeirPrevalencePct` replaces aggregate prevalence when > 0 (`livestock-tick.ts:770,1200`) |
| Bounds | `FULL_INDIVIDUAL_TABLE_CAP = 2500`, `SENTINEL_SAMPLE_CAP = 250`, `ANIMAL_IDS_PER_OP_CAP = 100`, `GENETICS_LEDGER_CAP = 400` (`livestock-cohorts.ts:57-65`) |
| Evidence class | source-verified |

### `manage_livestock action=report_disease` (`M/A/E`)

| Field | Value |
|---|---|
| Handler | `reportDiseaseFollowup` (`registry-livestock-followups.ts:401`) |
| Closed set | `REPORTABLE_PATHOGENS` has 10 entries: foot_and_mouth, tuberculosis, brucellosis, anthrax, scrapie, bse, high_path_ai, asf, prrs, respiratory (`livestock-reportable.ts:22-35`); `isNotifiablePathogen` also admits the four natural pathogens (`:64`) |
| Standstill | `orderStandstill` (`livestock-reportable.ts:275`): reportable order = 30 days (`REPORTABLE_STANDSTILL_DAYS = 30`), ASF/PRRS = `CALIBRATED_DISEASE_RESPONSE.asfSwine.traceBackLockDays`, severity fixed at 0.6 (1 for HPAI when depopulate is calibrated), `quarantined: true` |
| Geography | poultry HPAI persists `controlZoneMiles`; ASF/PRRS persists `standstillRadiusMiles`; `recordDiseaseControlZone` mirrors both to `extendedSystems.diseaseControlZones` so depopulating the herd cannot lift the zone (`livestock-reportable.ts:164`) |
| Night ageing | `advanceDiseaseControlZonesNight` decrements and drops expired zones (`livestock-reportable.ts:210`) |
| Caller args | reportable `standstillDays` is ignored and echoed; `orderStandstill` never takes a caller clear flag; for non-reportable notifiable pathogens the caller may pass `standstillDays` / `severity` |
| Observation | `STANDSTILL_ORDER` notice (`followups.ts:489`); `get_herd_status.standstill`; `herdDecisionProjection.outbreak` |
| Defect | the live-outbreak requirement (`fromLiveOutbreak`, `existingDiseaseRecord`, `approvedEvidence`) is applied **only** when `pathogen === 'high_path_ai'` (`followups.ts:411,428-445`) — any other reportable or notifiable pathogen can be declared on a healthy herd (BD-2) |
| Evidence class | source-verified |

## Notes

- The natural pathogen set is only `respiratory`, `enteric`, `mastitis`,
  `lameness` (dairy adds `high_path_ai`), so the natural draw rarely reaches a
  reportable pathogen; the reportable set is reachable primarily through the
  `report_disease` tool.
- Natural respiratory infection sets `disease.quarantined: true` for 14 days,
  which `standstillStatus` already reports as `reportable: true` (respiratory is
  in `REPORTABLE_PATHOGENS`).
- The per-head SEIR path can create a prevalence-only `disease` with
  `quarantined: false` (`livestock-tick.ts:1200`), so a pure SEIR outbreak does
  not itself block sale until a report or an aggregate infection exists.

