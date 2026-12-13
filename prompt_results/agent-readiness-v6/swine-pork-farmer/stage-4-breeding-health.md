# Stage 4 - Breeding and health

Tools: `manage_livestock` `breed`, `parturition`, `colostrum`,
`treat`, `report_disease`, `standstill_status`, `castrate`, `tag_id`;
`manage_herd_work`; Night gestation, disease and maternity.

## Evidence matrix

| Gate | Result | Tool / action | Handler | Engine mutation | Scheduler / Night | Persisted state | Observation | Source symbol | Evidence |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Exposed | Pass | `breed` | `breedLivestock` | sets `breeding.status = bred`, sire/genetics records | `advanceHerdGestation` each Night | `breeding`, `breedingInputs`, sire records | returned herd | `src/farmbench/tools/livestock/registry-livestock-husbandry.ts:221-...` | source-verified |
| Reachable | Pass | sow window | `breedingSpeciesForHerd('swine') = sow`; `BREEDING_WINDOWS.sow = {minAgeDays 240, minConditionScore 2.5, gestationDays 114}` | readiness gate from persisted age/condition | - | - | `BREEDING_NOT_READY` names the failing floor | `src/farmbench/engine/livestock-breeding.ts:42-46`; catalog cycle "114 d gestation" | source-verified |
| Reachable | Pass | re-breed | 5-day sow voluntary wait (`REBREEDING_WAIT_DAYS.sow`), then a 160-day target farrowing interval gate when `lastFarrowing*` is stamped | `rebreedingStatus`; `REPRODUCTION_CURVES.sow.targetCalvingIntervalDays` | - | `lastFarrowingYearIndex`, `lastFarrowingDay` | `REBREEDING_TOO_SOON` with `daysSinceFarrowing` | `registry-livestock-husbandry.ts:271-319`; `src/farmbench/engine/dairy-operations.ts:1482-1489` | source-verified |
| Executed | Pass | breed method | `natural` always settles; `ai` settles on a seeded conception roll from semen tier/heat/tank | - | - | `bred` only on conception | rejection lists allowed methods | `registry-livestock-husbandry.ts:373-...`; `livestock-ration.ts#conceptionProbability` | source-verified |
| Effective | Pass | Night farrowing | `advanceHerdGestation` on `night` phase applies `gestationLossProbability` (0.01 base + condition 0.06 + health 0.04 + disease 0.05 + THI, capped 0.25), the fractional `litterAccumulator` (sow litter 10), sets `lastFarrowing*` | Night gestation | `breeding` reopened, `head += litter`, `daysSinceBirth = 0` | `litterAccumulator`, farrowing stamps | head count | `src/farmbench/engine/livestock-breeding.ts:250-346`; `REPRODUCTION_CURVES.sow` (`livestock-growth.ts:401-406`) | source-verified |
| Effective | Partial | manual `parturition` | requires `daysBred >= 114`, then adds `Math.round(litterSize)` head, banks colostrum reserve, appends a `birth` movement | - | no loss roll, no accumulator, **no `lastFarrowing*` stamp** | `newbornHead`, `colostrumReserveL` | `colostrum` status in result | `src/farmbench/tools/livestock/registry-livestock-husbandry.ts:1459-1575` | source-verified; finding SW-02 |
| Effective | Pass | colostrum | `colostrum`, `give_colostrum`, `feed_colostrum` share one follow-up; window 2 days | - | - | `colostrumGivenL`, reserve | `colostrumStatus` | `registry-livestock-followups.ts:909-961`; `src/farmbench/engine/livestock-nutrition.ts:351-470` (`COLOSTRUM_WINDOW_DAYS = 2`) | source-verified |
| Effective | Pass | treat | `assessTreatmentPrecision` blocks species mismatch, requires a vet script for restricted products, extends withdrawal 1.5x on overdose; `recordTreatment` persists the withdrawal | - | sale gate reads the longest course | treatment records | `WITHDRAWAL_TOO_SHORT`, `checkLivestockSaleAllowed` | `registry-livestock-husbandry.ts:978-1090`; `src/farmbench/engine/livestock-health.ts#recordTreatment` | source-verified |
| Effective | Pass | reportable disease | `report_disease` orders a standstill (`REPORTABLE_STANDSTILL_DAYS = 30`) and quarantine; `standstill_status` reads it | - | movement certificate blocked | standstill record | sale-gate `STANDSTILL_BLOCK` days remaining | `src/farmbench/engine/livestock-reportable.ts#orderStandstill`, `#REPORTABLE_STANDSTILL_DAYS` | source-verified |
| Effective | Pass | disease draw | `advanceHerdDisease` annual hazard converted nightly, 14-day quarantine on a hit, vaccination coverage cuts it | - | Night | `disease`, quarantine stamp | `HERD_PREVALENCE` notice | `src/farmbench/engine/livestock-disease.ts#advanceHerdDisease` | source-verified |
| Reachable | Pass | `castrate` / `tag_id` | `ROUTINE_PROCEDURES` costs 1800 / 600 cents per head, min skill 0.5 / 0.3; castrate also needs the stockperson specialty and livestock-safety credential | procedure record + seeded complication on `husbandry.routine` | - | `procedures`, withdrawal on complication | `SKILL_TOO_LOW`, `OPERATOR_NOT_QUALIFIED` | `src/farmbench/engine/routine-husbandry.ts:39-102,213-330` | source-verified |
| Observable | Partial | action discovery | `castrate` and `tag_id` are dispatched but absent from the `manage_livestock` description and from the unused `MANAGE_LIVESTOCK_ACTIONS` enum | - | - | - | agent must discover them from source | `src/farmbench/tools/livestock/livestock.ts:97`; `registry-livestock.ts:3558-3588` | source-verified; finding SW-06 |
| Repeatable | Pass | herd work | hoof trim 3000c, weigh/draft 1500c, FEC drench 2000c; session cap 24, crew-hour gate | `runWeighSession`, `runDrenchDecision` | - | sessions, weight, body-condition history | completion data | `src/farmbench/engine/herd-work.ts` | source-verified |

## Trace notes

- Two farrowing authorities exist. The Night path is the calibrated one: it
  can lose the pregnancy, converges litters through the accumulator and stamps
  the farrowing date the re-breed gate reads. The manual `parturition` action
  is a deterministic shortcut that skips all three (SW-02). Neither path was
  executed here.
- `gestationLossProbability` and `thiConceptionPenalty` are the current
  remediation symbols named by the prompt; both are live on the Night path
  (`livestock-breeding.ts:296-309, 353-382`), not read-only helpers.
- Sow gestation is 114 days on both authorities, matching the catalog's
  "114 d gestation" cycle string.
