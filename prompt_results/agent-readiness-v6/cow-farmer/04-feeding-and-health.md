# Stage 4 — Feeding and health

**Verdict: Partially functional.**

Feed, water, minerals, treatment, vet calls, TMR mixing, the preventive-health programme,
herd-work days and routine procedures all have live handlers and engine callers. Ration and
growth helpers are consumed by the live tick rather than being advisory-only. The gaps are
discovery/readout level and there is no runtime proof.

## Evidence matrix

| Gate | Result | Evidence | Class |
| --- | --- | --- | --- |
| Exposed | Pass | `mix_tmr` (`src/farmbench/tools/registry/inputs.ts:598`); `manage_livestock` actions `feed`, `water`, `minerals`, `treat`, `call_vet`, `dehorn`, `castrate`, `tag_id`, `hoof_trim`, `dental` (`registry-livestock.ts#MANAGE_LIVESTOCK_ACTIONS`); `schedule_health_programme`/`run_herd_diagnostic`/`get_herd_health_status` (`herd-health.ts` 94.1–94.3); `manage_herd_work` (`src/farmbench/tools/registry/herd-work.ts:92`) | source-verified |
| Reachable | Pass | Herd mutations require an owned herd; `mix_tmr` and `manage_herd_work` need the livestock domain; phases `M/A/E`; `get_herd_health_status` is `*` | source-verified |
| Executed | Pass (code) | `evaluateRation` (`src/farmbench/engine/livestock-ration.ts`) is consumed by the husbandry tick; `rationSwitchPenalty` is called live at `src/farmbench/engine/livestock-husbandry.ts:363` (0.6 health/day while inside `RATION_TRANSITION_DAYS`) and in alerts; `weightAtAgeKg` is called by `livestock-cohorts.ts:293,703`, `livestock-detail-tick.ts:259` and the sale gate; `reserveCoverageDays`/`dailyMortality` feed `reserveQualityReport` and the tick | source-verified |
| Effective | Partial | Dairy ration is component-authoritative: a bare `tmr-ration` label is a 0.75 substitute until components are recorded (`evaluateRation`); a missing component lowers `outputMultiplier` to 0.5–0.75. `runHealthDiagnostic` (`herd-health-programme.ts:209`) gates skill → due → cash, posts `veterinary`/`cash`, records a seeded result, converts a measured SCC > 250k into mastitis plus a withdrawal treatment, and only writes a vaccination when the cold-chain roll beats `vaccineEfficacy` (fridge excursions from `advanceHerdWorkNight`). Herd work completion is gated by due day and remaining phase crew hours (`herdWorkCompletionGate`, `herdWorkPhaseHours`), and drenching reuses `drenchEfficacy` with a resistance accumulator | source-verified |
| Observable / recoverable | Pass | `get_herd_status` publishes ration status, bunk space, drench resistance, fridge excursions, BCS trend, minerals and colostrum with enabling tools; `get_herd_health_status` publishes due tasks and coverage; health alerts name `run_herd_diagnostic`; `herdHealthAlerts` escalates > 30 days overdue to high | source-verified |
| Settled / durable | Pass (code) | Vet costs post once through the ledger and cash is re-derived (`accountBalanceCents(ledger,'cash')`); treatments persist on the herd and drive the withdrawal chain; herd-work sessions are bounded (`MAX_HERD_SESSIONS` 24) and pruned | source-verified |
| Repeatable / economical | Not re-probed | No run; feed cost vs milk/gain not measured | not re-probed |

## Full trace

1. **`manage_livestock action=feed|water`** → core handler table
   (`LIVESTOCK_ACTION_HANDLERS`, `registry-livestock.ts:3631`); feed accepts
   `components`, `rationId`, `inventoryLotId`, `quantityKg`, `bunkCmPerHead`,
   `transitionDays`, `moldRisk`, and cohort/animal scoping through `parseAnimalScope`.
   The Night tick consumes feed reserve (`livestock-tick.ts#finalizeHerdTick`) and
   `livestock-husbandry.ts#herdDiscipline` derives gain/yield multipliers.
2. **`mix_tmr`** (`inputs.ts`) → TMR lot with components, grain share, calibration debit,
   frozen/soaked feed and pad traffic read from the lot (`Observation.tmrMixing`).
3. **`treat` / `call_vet`** → husbandry handlers; `assessTreatmentPrecision`
   (`livestock-husbandry.ts`) gates dose/route/species, `recordTreatment`
   (`livestock-health.ts`) persists a withdrawal course; `callVetLivestock`
   (`engine/livestock/call-vet.ts`) posts the fee and clears disease through a vet script.
4. **`manage_livestock action=dehorn|castrate|tag_id|hoof_trim|dental|pen_cleaning`** →
   `routineProcedureHusbandry` → `applyRoutineProcedure`
   (`src/farmbench/engine/routine-husbandry.ts`) gated on `routineOperatorSkill` and cash,
   posting cost and appending a bounded record with a seeded complication on
   `husbandry.routine`.
5. **`schedule_health_programme`** → `scheduleHealthProgramme` writes/updates one bounded task
   (cap 12) due now.
6. **`run_herd_diagnostic`** → `runHealthDiagnostic` (see above). A named non-owner worker must
   be available and be a `stockperson`; vaccination and pregnancy checks need the
   `vet_assistant` certification when certifications are supplied.
7. **`manage_herd_work schedule|weigh|drench|trim`** → `src/farmbench/engine/herd-work.ts`;
   `scheduleHerdWorkDay` prices hoof trim 3,000 c/4 h, weigh 1,500/2 h, drench 2,000/3 h,
   rejects past days, and completion records a direct chore under the per-herd phase allowance
   (`HERD_CHORE_PHASE_CAP`) with overtime posting (`herdChoreOvertimeCostCents`).
8. **Night**: `advanceHerdWorkNight` warms an unpowered fridge toward 20 °C (excursion at
   9 °C), `advanceSpeciesChoresNight`, disease/SEIR and mortality run in
   `src/farmbench/engine/livestock-tick.ts#advanceHerdForTick`.
9. **Ledger/NAV**: vet, routine, overtime and herd-work costs post to `veterinary`/`cash` or
   `labour`/`cash`; reserves enter inventory NAV and herd value enters livestock NAV.

## Findings and leads

- **Low (F-04-01)**: `get_herd_health_status` defaults to the first herd without a hint that it
  did so (it does echo `herdId`).
- **Low (F-03-02)** shared with stage 3: `nextDueDay` year loss.
- **Medium (F-04-02)**: vaccination coverage is only written on a cold-chain success, and the
  fridge excursion counter is advanced by the Night herd-work pass; the tool result reports
  `vaccineEffective:false` but the herd keeps zero coverage and the alert path does not name
  the power/fridge repair tool. An agent sees the failure but not the fix.

## Not verified

Feed intake, BCS drift, vaccine outcome and mortality were not executed (`not re-probed`).
