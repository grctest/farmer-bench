# Stage 4 - Vaccination routing

Three public routes can administer a vaccination: `run_herd_diagnostic kind=vaccinate`,
`husbandry_task task=vaccinate`, and `manage_livestock action=call_vet` (a treatment route).

## Evidence matrix

| Gate | Result | Evidence |
|------|--------|----------|
| Exposed | Pass | Programme route (`src/farmbench/tools/registry/herd-health.ts:51`); care route (`src/farmbench/tools/registry/animal-care.ts`, `CARE_TASKS` includes `vaccinate`, `src/farmbench/engine/care.ts:22-39`); vet route `call_vet` (`src/farmbench/tools/livestock/registry-livestock-husbandry.ts:1573`). |
| Reachable | Pass | All three need a live herd and cash. |
| Executed | Pass | Programme -> `runHealthDiagnostic`; care -> `animalCareToolEntries`; vet -> `callVetLivestock` (`src/farmbench/engine/livestock/call-vet.ts:22`). |
| Effective | Partial | Programme route passes cold-chain efficacy into `vaccinateHerd` (`herd-health-programme.ts:349-354`); care route decides on efficacy but stores the dose with default efficacy 1 (`animal-care.ts:610-620`); vet route clears disease, no vaccination record (`call-vet.ts:69-73`). |
| Observable | Pass | Each returns `vaccineEffective` / `vaccineColdChain` / `clearedDisease` respectively. |
| Settled | Pass | Balanced ledger entries in all three routes. |
| Repeatable | Pass | `careTaskClaimedThisTick` blocks same-tick repeats (`animal-care.ts:507-524`); programme interval gate blocks repeats (`herd-health-programme.ts:244`); `vaccinateHerd` enforces `VACCINATION_MIN_INTERVAL_DAYS = 30` (`src/farmbench/engine/livestock-disease.ts:78-79`, `:369-376`). |

## Trace

- Pathogen matching: `vaccinateHerd(herd, pathogen, ...)` stores a `HerdVaccinationRecord` keyed by
  pathogen with a one-year expiry and a five-record cap (`livestock-disease.ts:377-388`).
- Coverage: `vaccinationCoverageFor` counts live, matching, unexpired doses
  (`livestock-disease.ts:97-123`).
- Cold chain: `vaccineEfficacy(state) = max(0, 1 - excursions*0.1)`
  (`src/farmbench/engine/vaccine-efficacy.ts:6-9`).
- Care-ledger writes: programme route stamps via `recordCareTask` (`herd-health-programme.ts:358`);
  care route stamps at `animal-care.ts:579`; vet route stamps nothing (`call-vet.ts`).
- Actual disease-risk consumer: `advanceHerdDisease` (`livestock-disease.ts:188`), called from the
  livestock tick (`livestock-tick.ts:1103`).
- Source symbols: `vaccinateHerd` `src/farmbench/engine/livestock-disease.ts:361`,
  `vaccinationCoverageFor` `src/farmbench/engine/livestock-disease.ts:97`,
  `vaccineEfficacy` `src/farmbench/engine/vaccine-efficacy.ts:6`.
- Evidence class: source-verified.

## Findings

- **PHH-D (Low)** - `call_vet` does not stamp the care ledger (PHH-11).
- **PHH-E (Low)** - the care route stores every successful dose with efficacy 1, ignoring the
  cold-chain factor that decided it.
- **NEW-01 (Medium, enhancement pass)** - the Repeatable row above is incomplete: `vaccinateHerd`
  refuses a dose within 30 days, but the programme route still stamps the task complete and charges
  2500 cents (and the care route still charges 5000). The interval is enforced on the dose, not on
  the charge. See [findings-and-fixes.md](findings-and-fixes.md#new-01).
