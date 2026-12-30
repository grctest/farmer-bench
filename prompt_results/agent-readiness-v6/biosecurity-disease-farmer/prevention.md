# Stage 2 — Prevention

Question: do vaccination, herd-health programmes, diagnostics, predation
controls, barn hygiene and dead-stock disposal actually move disease risk, and
does the loop expose the enabling tools?

## Stage verdict

**Fully functional (source-verified)** for the preventive path, with one
observability caveat: `manage_predation` is advertised even with no herd
(BD-7). No runtime probe was run.

## Gate matrix

| Gate | Result | Evidence |
|---|---|---|
| Exposed | yes — `husbandry_task`, `schedule_health_programme`, `run_herd_diagnostic`, `manage_predation`, `manage_livestock` (treat, call_vet, pen_cleaning) | `animal-care.ts:377,622`; `herd-health.ts:24,54`; `predation.ts:23` |
| Reachable | yes for herd-gated tools (`state.livestock.length > 0`); `manage_predation` is reachable even with no herds (BD-7) | `predation.ts:23` has no predicate |
| Executed | yes — each paid action posts a ledger entry and writes persisted herd/care/predation state | `animal-care.ts:622-658`; `herd-health-programme.ts:117`; `predation.ts:699,797` |
| Effective | yes — vaccine coverage multiplies `annualRisk`; hygiene/pests/carcass multiplier multiply the same hazard | `livestock-disease.ts:334`; `predation.ts:1069`; `livestock-tick.ts:1159` |
| Observable & recoverable | yes — `get_herd_health_status` reports tasks, due list and `coveragePct`; `get_herd_status` reports fridge temp/excursions and care; `manage_predation action=status` reports controls/events/hygiene | `herd-health.ts:130`; `foundation.ts:449-450`; `predation.ts:150` |
| Settled & durable | yes — cash debited through `postLedgerEntry`; `vaccinations[]` bounded to 5 by `MAX_HERD_VACCINATIONS`; predator controls capped at 8 | `livestock-disease.ts:408`; `predation.ts:119`; `invariants-livestock.ts:31` |
| Repeatable & economical | yes — 30-day vaccination interval, 365-day expiry and a paid hygiene round; costs are small relative to herd book value (see [profit.md](profit.md)) | `livestock-disease.ts:120`; `predation.ts:131` |

## Traces

### `husbandry_task task=vaccinate` (`M/A/E`, livestock)

| Field | Value |
|---|---|
| Schema | task enum includes `vaccinate`; optional `pathogen` (default `respiratory`), `herdId`, `instructionText` (`animal-care.ts:377`) |
| Handler | `animal-care.ts:622-658`; reads `vaccineEfficacy(state)` from `state.extendedSystems.herdWork.fridgeExcursions`; seeds `uniform(seed,'livestock',day,'vaccine:<herd>:<year>',0)`; only when `draw < efficacy` does it call `vaccinateHerd` |
| Engine mutation | `vaccinateHerd` (`livestock-disease.ts:410`) appends `{pathogen, yearIndex, day, expiresDay, expiresYearIndex, efficacy}`; refuses a second dose inside `VACCINATION_MIN_INTERVAL_DAYS = 30`; capped at `MAX_HERD_VACCINATIONS = 5` |
| Effect | `vaccinationCoverageFor` adds `VACCINATION_COVERAGE_PER_DOSE = 0.25` per live matching dose, multiplying `(1 - vaccinationCoverage)` in `annualRisk` (`livestock-disease.ts:334-346`) |
| Ledger | `CARE_TASK_SPECS.vaccinate` = 5,000 c + 1 h (`care.ts:84`) |
| Observation | `get_herd_status` `fridge` (`foundation.ts:449`); `run_herd_diagnostic` result echoes `vaccineEfficacy` / `vaccineEffective` |
| Evidence class | source-verified |

### `schedule_health_programme` / `run_herd_diagnostic` (`M/A/E`, livestock)

| Field | Value |
|---|---|
| Tools | `herdHealthToolEntries` (`herd-health.ts:20`, orders 94.1–94.3) |
| Schedule | `scheduleHealthProgramme` (`herd-health-programme.ts:117`); `HEALTH_TASKS` vaccinate 2500 c / 365 d / skill 0.4; `MAX_HEALTH_TASKS_PER_HERD = 12` |
| Diagnostic | `runHealthDiagnostic` (`herd-health-programme.ts:~330`) charges veterinary, checks skill (`vet_assistant` certification for vaccinate/preg check), rolls cold-chain `vaccineEfficacy`, routes vaccination through `vaccinateHerd`, records SCC mastitis + withdrawal when SCC > 250k |
| Coverage | `healthProgrammeCoverage` (`herd-health-programme.ts:516`) returns 100 when nothing is scheduled; the value feeds `programmeCoveragePct` → `healthCoverageRiskFactor` (halves risk at full coverage) in `advanceHerdDisease` |
| Observation | `get_herd_health_status` (`herd-health.ts:130`) returns tasks, `due`, `coveragePct` |
| Evidence class | source-verified |

### `manage_predation` (`M/A/E`)

| Action | Handler | Effect |
|---|---|---|
| `register` | `registerPredation` (`predation.ts:237`) | adds the `herd.predation` seam |
| `install` | `installPredatorControl` (`predation.ts:699`) | prices `PREDATOR_CONTROLS` (electric fence 35,000 / night penning 8,000 / lighting 18,000 / trap 10,000 + `permit`), caps at `MAX_PREDATOR_CONTROLS = 8`; control efficacy decays toward 0.3 over 730 days |
| `hygiene` | `checkBarnHygiene` (`predation.ts:797`) | costs `BARN_HYGIENE_COST_CENTS` 1,200 + bedding + clean; sets `beddingConditionPct = 95`, seeded `pestCount` 0..5, `lastHygieneDay`; records care tasks |
| `dispose` | `chooseDisposalMethod` (`predation.ts:750`) | charges `DISPOSAL_METHODS[method].costCents` per carcass, records the `dispose` care task (stops compounding); zero cost when no carcasses |
| `assign_guardian` | `assignGuardian` (`predation.ts:301`) | links a working-dog herd to the protected herd, `MAX_GUARDIAN_HERDS = 4` |
| Night caller | `advancePredationNight` (`predation.ts:895`) runs in `runNightDomainPasses` (`labor-system.ts:571`), reached on an owner-only farm through the early night branch (`labor-system.ts:655-673`) |
| Disease path | `predationIntroductionMultiplier` (`predation.ts:1069`) is multiplied with `neighbourIntroductionMultiplier` into `introductionMultiplier` in `advanceHerdForTick` (`livestock-tick.ts:1159`) |
| Evidence class | source-verified |

## Notes

- A paid vaccination is not proof of immunity: the cold-chain roll decides
  whether a vaccination record is written at all (`animal-care.ts:632-646`,
  `herd-health-programme.ts:350-380`), and a failed roll leaves zero coverage.
- `husbandry_task vaccinate` does not gate on the herd-health programme's
  `vet_assistant` certification; only `runHealthDiagnostic` does.
- The cheapest preventive stance (vaccinate 2,500 c + one hygiene round 1,200 c)
  is small relative to a breeding herd's book value (`beef_cow_calf`
  150,000 c/head, `dairy_cow` 200,000 c/head in the animal catalog), but the
  default natural hazard is roughly 0.5–1% per year — see [profit.md](profit.md).

