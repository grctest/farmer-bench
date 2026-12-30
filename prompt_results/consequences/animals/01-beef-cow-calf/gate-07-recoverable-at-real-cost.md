# Gate 7 — Recoverable at real cost

## Verdict

**Partially functional.** The reachable paid recoveries cover feed/water, paddock rest, bedding/pen cleaning, vet visits, assisted calving, colostrum, targeted drench, treatment, manure removal, incident cleanup, and disposal. Recoveries do not erase disease, withdrawal, mortality, or incident history, but the incident decay bug (F-03) and bedding omission gap (F-07) distort residual damage.

## Trace tuple

| Required element | Current evidence |
|---|---|
| Public tool/action and schema | `manage_livestock` `feed`, `water`, `treat`, `colostrum`, `assist_birth`, `parturition`, `call_vet`, `deworm`-equivalent `husbandry_task`, `minerals`, `remove_manure`, `clean_incident`, `remediate_pen`, `shelter`; `husbandry_task` `feed`, `water`, `bedding`, `clean`, `pen_cleaning`, `vaccinate`, `deworm`, `foot_trim`, `inspect`, `vet`, `dispose`; `rotate_pasture`; `manage_water`; `manage_herd_work`; `issue_vet_script` before `call_vet`. |
| Registration / availability | All require live livestock; vet requires a live paid script; vaccination/pregnancy diagnostics require the published operator skill and `vet_assistant` certification; treatment costs and withdrawal are checked; paid actions fail on insufficient cash. |
| Handler | `creditCareReserves`, `invokeRotatePasture`, `runHealthDiagnostic`, `callVetLivestock`, `assistBirthLivestock`, `giveColostrum`, `applyRoutineProcedure`, `removeManureLivestock`, `cleanIncidentLivestock`, `remediatePenLivestock`, and `dispose` handling in `animal-care`. |
| Engine mutation | `recordCareTask` writes the care stamp and applies a health delta (bounded to one paid stamp per task per day); `creditCareReserves` moves feed/water into reserves and posts a ledger debit; `applyPenRemediation` restores pen bedding to 95%; `restPaddockGrowth`/`advancePaddockRest` restores rest and forage and decays parasite load; `callVetLivestock` clears non-reportable disease for a fee; `giveColostrum` records fed/missed calves; `cleanIncidentLivestock` applies residual severity; `dispose` writes the disposal task. |
| Scheduler / Night caller | Night enforces feed/water consumption, care penalties, disease, gestation, incidents, and disposal; no paid action is a free state reset. |
| Persisted state | `feedReserveKg`, `waterReserveL`, `care.recentTasks`, `lastBedding*`/`lastFed*`/`lastVet*`, `treatments`, `vaccinations`, `colostrum`, `disease`, `paddock.restDays`, `paddock.parasiteLoad`, `incident.severityPoints`, and the ledger. |
| Observation / alert | `careStatus` reasons, `reserveAlerts`, `dueHealthTasks`, `herdHealthAlerts`, incident notices, and `disposalCompoundingPreview` name the conditions and, in most cases, an enabling tool. |
| Recovery action | Each action is paid or bounded: `CARE_TASK_SPECS` costs (e.g. vet 15,000c, dispose 2,500c, pen_cleaning 1,200c, vaccinate 5,000c, deworm 1,500c), vet script fee, `runHealthDiagnostic` task costs, cleanup cost per incident point, `PEN_REMEDIATION_FEE_CENTS`, disposal compounding, and no duplicate same-tick credit. |
| Buyer / disposal gate | Treated animals still block sale through `livestockSaleGate` until withdrawal completion; a vet-cleared disease is removed only through `clearHerdDisease`; dead stock is removed only by the disposal path. |
| Ledger / NAV settlement | Each recovery posts directly to ledger accounts (`veterinary`, `feed`, `utilities`, `repairs`, `contractor_expense`, `losses`) and reconciles cash via `accountBalanceCents`; recovery health/condition changes alter future cull/NAV values but do not mint cash. |
| Exact source symbols | `src/farmbench/engine/care.ts#recordCareTask`, `#creditCareReserves`, `#CARE_TASK_SPECS`; `src/farmbench/engine/livestock-husbandry.ts#applyPenRemediation`; `src/farmbench/engine/grazing.ts#restPaddockGrowth`; `src/farmbench/engine/livestock-nutrition.ts#giveColostrum`; `src/farmbench/tools/livestock/registry-livestock-husbandry.ts#assistBirthLivestock`; `src/farmbench/tools/livestock/registry-livestock.ts#removeManureLivestock`, `#cleanIncidentLivestock`, `#remediatePenLivestock`; `src/farmbench/tools/registry/animal-care.ts`. |
| Evidence class | `source-verified`; no runtime probe. |

## Residual damage and cost notes

- Colostrum can only be given inside `COLOSTRUM_WINDOW_DAYS=2`; `giveColostrum` refuses after the window and does not erase a prior missed-calf count.
- Incomplete/under-dose treatment can fail to clear the condition; the `treatmentPrecision` record persists and `deriveClinicalSick` continues to treat failed courses as clinical.
- `advanceHerdIncidentsNight` persists the pre-cleanup severity, so paying the cleanup fee is the only way to stop the full incident debit (F-03).
- A beef herd with no recorded bedding task never receives `winterBeddingShortfall` because `beddingAgeDays` is `null`; the global `beddingShort` flag only reaches the poultry health branch (F-07).
- `assist_birth` is refunded to the operator only as a bounded risk roll: it charges `ASSIST_FEES_CENTS` (jack/vet/section) and draws from the assigned worker's skill, never a caller label; the section method caps dam penalty at 5 and guarantees the calf.
- `remove_manure` charges `manureHandlingEconomics` and clears only the calculated handling tonnage; it is paid, but a repeated same-tick call can remove additional paid tonnage because the handler does not reject through `careTaskClaimedThisTick` before charging (the shared `recordCareTask` stamp remains idempotent).
- Same-day repeat care claims do not stack health credits (`careTaskClaimedThisDay`), so multi-day debt needs multi-day care.
