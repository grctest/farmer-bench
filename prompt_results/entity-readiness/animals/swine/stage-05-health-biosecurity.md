# Stage 05 — Health and biosecurity

## Scope

ASF/PRRS reportable standstill (3-mile radius, 30-day trace-back), no
self-certification, treatment withdrawal, DON/mycotoxin refusal, quarantine,
cleaning and mortality persistence.

## Evidence matrix

| Gate | Result | Evidence class | Notes |
|---|---|---|---|
| Exposed | Pass | source-verified | `manage_livestock action:report_disease/standstill_status/treat/parturition/manage_feed_safety/colostrum`, `husbandry_task`, `manage_herd_health` |
| Reachable | Pass | source-verified | phase `M/A/E`; HPAI report evidence gate only for poultry |
| Executed | Pass | source-verified | `orderStandstill` state-owned 30 d/3 mi; `recordTreatment` withdrawal; `feedHazardHealthFactor` |
| Effective | Pass | source-verified | ASF/PRRS sets `quarantined` + `standstillRadiusMiles` 3 + 30 d; sale gate returns `QUARANTINE_BLOCK`/`STANDSTILL_BLOCK`; withdrawal blocks; hazard cuts health/mortality |
| Observable | Pass | source-verified | `STANDSTILL_ORDER` notice; `withdrawalClocks` in herd detail; `NOTICE-FEEDHAZARD-*`; `get_food_safety_status` |
| Settled & durable | Pass | source-verified | disease persisted; aged nightly; control zone persisted; withdrawal clock tick-based |
| Repeatable | Pass | source-verified | `advanceHerdDisease` per Night |

## Trace

| Layer | Detail | Symbol | Evidence |
|---|---|---|---|
| Reportable constants | `REPORTABLE_PATHOGENS` includes `asf`,`prrs`; `SWINE_REPORTABLE_PATHOGENS`; `CALIBRATED_DISEASE_RESPONSE.asfSwine` `{standstillMiles:3, traceBackLockDays:30}` | `livestock-reportable.ts:17-50`; `calibrated-livestock.ts:607-610` | source-verified |
| Standstill | `orderStandstill` (state-owned days/radius, ignores caller `standstillDays`) sets `disease{quarantined, daysRemaining, standstillRadiusMiles}`; `recordDiseaseControlZone` persists farm zone | `livestock-reportable.ts:275-335`; `registry-livestock-followups.ts:461-500` | source-verified |
| Sale gate | checks clinical sickness → arrival standstill → `herdQuarantined` → bought-in quarantine → material vector → `insideStandstillRadius` → withdrawal | `livestock-sale-gate.ts:520-740` | source-verified |
| Disease tick | `advanceHerdDisease` decrements `daysRemaining`, quarantines new infections 14 d, clears at 0 | `livestock-disease.ts:220-310` | source-verified |
| Treatment | `recordTreatment` + `withdrawalTicksRemaining`; `TREATMENT_PRODUCT_RULES` has swine entries (wormer 48, antibiotic 48, antibiotic-la 72, controlled-sedative 120) | `livestock-health.ts:154-260`; `livestock-husbandry.ts:1042-1099` | source-verified |
| Feed hazard | `feedHazardHealthFactor` consumed on Night: cuts `feedQuality`, `hazardHealthPenalty`, `hazardMortality`, raises notice | `livestock-tick.ts:1460-1490` | source-verified |
| No self-certification | `callVetLivestock` refuses reportable diseases (`REPORTABLE_DISEASE_HOLD`); `buy_livestock` echoes `veterinaryCleared` as ignored | `livestock/call-vet.ts:50-65`; `registry-livestock-sales.ts:2061-2072` | source-verified |
| Quarantine | `quarantine_herd` 14 d default, clamp 90 d, blocks the gate | `registry-livestock-sales.ts:1810-1862` | source-verified |
| Cleaning | `CARE_TASK_SPECS.pen_cleaning` (1 h, 1,200¢, +0.5 health); `checkBarnHygiene` | `care.ts:77-83`; `predation.ts` | source-verified |
| Mortality | Night mortality settled through `settleMortality` (integer head + debt), death movements recorded | `livestock-tick-helpers.ts` | source-verified |

## Findings

- **SW-01 is resolved** — ASF/PRRS standstill + 3-mile radius + 30-day
  trace-back are live and enforced by the shared gate.
- No open health/biosecurity defects found in this pass.

## Verdict

**Fully functional** for the reportable-disease, withdrawal, quarantine and
feed-hazard chain.

