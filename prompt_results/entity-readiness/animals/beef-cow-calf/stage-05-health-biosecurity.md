# Stage 5 — Health and biosecurity: best and worst

Scenario reasoned about (not run): seed `beef-cow-calf-audit-7`, ruleset
`realism_v1`, canonical opening, 365 days. Runtime not re-probed.

**Verdict: partially functional in source.** Treatment, withdrawal, disease,
welfare, dystocia and vet calls are live. The colostrum consequence is the weak
link (BF-03).

## Evidence matrix

| Claim | Exact source symbol | Evidence class |
| --- | --- | --- |
| Treatment records persist with a label withdrawal period | `src/farmbench/engine/livestock-health.ts#recordTreatment`; writers include `treatLivestock`, routine complications, health programmes, herd-work drench |
| Withdrawal blocks sale until the longest course lapses | `src/farmbench/engine/livestock-health.ts#withdrawalTicksRemaining`, `checkLivestockSaleAllowed`; enforcement at `src/farmbench/engine/livestock-cohorts.ts#saleGateForHerd` inside `src/farmbench/engine/livestock-sale-gate.ts#livestockSaleGate` | source-verified |
| Disease progresses and infects | `src/farmbench/engine/livestock-disease.ts#advanceHerdDisease` (annual hazard → daily, 14-day quarantine) | source-verified |
| Vaccination is recorded, interval-gated and coverage-scaled | `vaccinateHerd`, `VACCINATION_MIN_INTERVAL_DAYS` 30, `VACCINATION_COVERAGE_PER_DOSE` 0.25 | source-verified |
| Welfare reflect condition | `src/farmbench/engine/livestock-welfare.ts#herdWelfare` (health 20%, space, housing, bedding, SCC, care, procedures, facilities) | source-verified |
| Dystocia can threaten cow and calf unless assisted | `src/farmbench/engine/livestock-husbandry.ts#dystociaAtCalving` (calfLost, dam penalty), called from `advanceHerdForTick` on every calving; assisted path `assistBirthLivestock` | source-verified |
| Assisted birth only inside the last 7 days of gestation, paid, with jack/vet/section ladder | `assistBirthLivestock` (`registry-livestock-husbandry.ts:771`) | source-verified |
| Colostrum action is reachable with a 2-day window and 2 L/calf | `src/farmbench/engine/livestock-nutrition.ts#giveColostrum`, `COLOSTRUM_WINDOW_DAYS` (2), `COLOSTRUM_LITRES_PER_CALF` (2); action routed via `colostrumFollowup` (`registry-livestock-followups.ts:946`) | source-averse |
| Missed colostrum reduces calf health | only mortality inside the window: `colostrumMortalityInputs` → `herdSufficiency.neonatalMortality`; after the window returns no penalty | source-verified (gap → BF-03) |
| Vet call reachable and settles its fee | `src/farmbench/engine/livestock/call-vet.ts#callVetLivestock` (requires a vet script, 8,000¢ adjusted by reputation, clears disease, +10 health) | source-verified |
| Clinical-sickness hold is state-owned | `src/farmbench/engine/livestock-health.ts#deriveClinicalSick`, `isClinicallySick`, `CLINICAL_SICK_CODE`; persisted by `advanceHerdForTick`, enforced first in `livestockSaleGate` | source-verified |

## Complete trace

- **Tools/schemas:** `manage_livestock` actions `treat`, `colostrum`,
  `parturition`, `assist` (parturition), `call_vet`, `vaccinate`,
  `report_disease`, `depopulate`, `standstill_status`; herd-health tools
  `schedule_health_programme`, `run_herd_diagnostic`, `get_herd_health_status`.
- **Registration/availability predicate:** `manage_livestock` requires a herd;
  health-programme tools are in `LIVESTOCK_ONLY_TOOLS` (hidden until
  `hasDomain(state,'livestock')`).
- **Handler:** `HUSBANDRY_ACTION_HANDLERS` in
  `registry-livestock-husbandry.ts` (`treat`, `call_vet`, `parturition`, …),
  follow-up handlers in `registry-livestock-followups.ts` (`colostrum`,
  `report_disease`, `depopulate`), `callVetLivestock` engine.
- **Engine mutation:** `herd.treatments[]`, `herd.disease`, `herd.vaccinations[]`,
  `herd.healthPct`, `herd.clinicalSick`, `herd.colostrum` (reserve, calves fed/missed,
  birth stamp).
- **Scheduler/Night caller:** `advanceHerdForTick` derives disease, prevalence,
  clinical sickness and mortality at Night; `advanceHerdDisease` inside it.
- **Persisted state/invariants:** treatments bounded, vaccination records
  validated (`assertVaccinationRecords`), health 0..100.
- **Observation:** `HerdObservation.withdrawal`, `withdrawalClocks`,
  `standstill`, `welfare`, `mineral.copper.saleGate`, colving-due, notices
  (`DYSTOCIA`, `HERD_INFECTION`, `HERD_PREVALENCE`).
- **Ledger/NAV settlement:** treatment/vet fees post `veterinary` debit / cash
  credit; mortality writes down herd book value through
  `applyMortalityWriteDown`.

## Findings

- **BF-03 (Medium)** missed-colostrum consequence expires with the window and
  never touches health. See `findings-and-fixes.md`.
- **BF-05 (Medium)** inbreeding is recorded but never priced on the health path.
