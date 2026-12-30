# 04 — Feeding and health

## Scope

`mix_tmr`, `manage_livestock` `feed`/`water`/`minerals`/`treat`/`call_vet`,
`schedule_health_programme`/`run_herd_diagnostic`, `manage_herd_work`
`schedule`/`weigh`/`drench`/`trim`, and species-appropriate `manage_livestock`
`dehorn`/`castrate`/`tag_id`/`hoof_trim`/`dental`; trace ration phase changes,
reserve cover, BCS, vaccine cold chain, withdrawal, resistance, biosecurity,
movement certificates, and standstill recovery.

## Stage verdict

**Fully functional (source-verified).** All feeding, health-programme, herd-work
and routine-procedure actions exist with real Night callers, paid ledger entries and
bounded records. Health/withdrawal gates feed the unified sale gate. Residual
friction is limited to discovery of the routine-procedure routine-skill gate and
the fact that the `herd-work` fridge is only created by a powered farm.

## Evidence matrix

| Gate | Action | Registration → availability | Handler / engine | Night caller | Persisted state | Evidence |
|---|---|---|---|---|---|---|
| Exposed | `mix_tmr` | inputs registry (`src/farmbench/tools/registry/inputs.ts:598`), `LIVESTOCK_ONLY_TOOLS` | `TMR_COMPONENTS` mix; mutation creates tmr lot | `advanceHerdForTick` consumes ration | `inventory` tmr lot (`tmrMix`) | source-verified |
| Exposed | `feed` | `LIVESTOCK_ACTION_HANDLERS` (`registry-livestock.ts:3694`) → `feedLivestock` | `evaluateRation`, `rationSwitchPenalty`, `assessBunkSpace` | `finalizeHerdTick` | `herd.feedLot.components`, `feedReserveKg` | source-verified |
| Exposed | `water` | `waterLivestock` | `waterSystemStatus`, `waterFreezeFraction` | `waterAvailabilityForHerd` | `herd.waterReserveL` | source-verified |
| Exposed | `minerals` | `minerals` in `LIVESTOCK_ACTION_HANDLERS` | `mineralStatus` | — | `herd.mineralState` | source-verified |
| Exposed | `treat` | `treatLivestock` | `recordTreatment`, `withdrawalTicksRemaining` | `withdrawalTicksRemaining` | `herd.treatments` | source-verified |
| Exposed | `call_vet` | `callVetLivestock` | paid vet script; `assessTreatmentPrecision` | — | `herd.vetScripts` / ledger | source-verified |
| Exposed | `schedule_health_programme` | `herdHealthToolEntries` (`registry/herd-health.ts:24`) | `programme` schedule, negative | `runHealthDiagnostic` | `herd.healthProgramme` | source-verified |
| Exposed | `run_herd_diagnostic` | `herdHealthToolEntries` (:54) | `runHealthDiagnostic` (`herd-health-programme.ts`) | `health.treatment` stream + `vaccineEfficacy` | `herd.vaccinations`, diagnostics | source-verified |
| Exposed | `manage_herd_work schedule` | `herdWorkToolEntries` (`registry/herd-work.ts:92`) | `scheduleHerdWorkDay` (`herd-work.ts`) | `advanceHerdWorkNight` (fridge) | `extendedSystems.herdWork.sessions` | source-verified |
| Exposed | `weigh` / `drench` / `trim` | same group | `runWeighSession` / `runDrenchDecision` / `runHoofTrimSession` | session completion | `avgWeightKg`, `drenchResistance`, `fecEpg` | source-verified |
| Exposed | `dehorn`/`castrate`/`tag_id`/`hoof_trim`/`dental` | `HUSBANDRY_ACTION_HANDLERS` → `routineProcedureHusbandry` | `ROUTINE_PROCEDURES`, `routineOperatorSkill` | — | `routine` records | source-verified |

## Trace detail

- **Ration and phase changes:** `evaluateRation` (`livestock-ration.ts`) scores a mix
  against the phase needs (lactation/gestation/growth); `rationSwitchPenalty`
  charges an abrupt transition; `thermalBandsForDay`/`heatIntakeFactor` adjust for
  weather. `weightAtAgeKg` (`livestock-growth.ts`) gives age-structured weight, and
  `reserveCoverageDays` (`livestock-reserves.ts`) projects cover; `dailyMortality`
  applies shortage mortality.
- **Forage consumption:** `applyForageWorkOrderCompletion` (`forage.ts`) applies a
  harvest work order; winter top-ups cover only the remaining need and only
  consumed stored-feed value is charged.
- **Vaccine cold chain:** `advanceHerdWorkNight` warms the fridge on power loss
  (4 °C target, 9 °C excursion); `vaccineEfficacy` = `max(0, 1 - excursions*0.1)`.
  `runHealthDiagnostic` rolls on `health.treatment` and treats a vaccination as
  effective only under the returned efficacy.
- **Withdrawal and resistance:** `recordTreatment` writes `herd.treatments`;
  `withdrawalTicksRemaining` (max over courses) is the sale gate input.
  `runDrenchDecision` moves `drenchResistance` by +0.05 / -0.02 / +0.01 and stamps
  the product's `defaultWithdrawalTicks`.
- **Biosecurity and standstill:** `advanceHerdDisease` uses vaccination coverage +
  hygiene; `arrivalStandstill` blocks quick resale; `report_disease` starts a
  standstill that clears through `standstillStatus`.
- **Movement certificates:** `manage_livestock action=movement` records a movement
  certificate; the sale gate refuses `CERTIFICATE_REQUIRED` without one.
- **Herd work allowance:** `recordDirectHerdChore` caps `HERD_CHORE_PHASE_CAP`
  chores per phase and prices overtime at 2 h loaded wage.
- **Routine procedures:** `routineProcedureHusbandry` gates on species (swine
  denies dehorn/hoof_trim/dental) and on the operator skill.

## Gaps

- No cattle-only 365-day feed budget/margin exists (COW-01).

