# 04 — Vaccination routing

> Post-remediation (2026-12-31): implemented and verified — see [findings-and-fixes.md](findings-and-fixes.md#implementation-status). The stage text below is the pre-remediation audit snapshot.


**Stage status: Partially functional.** Three public routes can vaccinate or
call a vet, but they do not share one economic or contractual model: the
programme route is 2,500c and locked to `respiratory`, the care route is 5,000c
with a caller-chosen pathogen and an efficacy-recording drift, and `call_vet` is
8,000c with a vet script and no care stamp. The programme route is the only one
that can build durable coverage, and only for one pathogen.

Evidence snapshot: 2026-12-29, source-only. No runtime probe.

## Route comparison

| Dimension | `run_herd_diagnostic kind=vaccinate` | `husbandry_task task=vaccinate` | `manage_livestock action=call_vet` |
|---|---|---|---|
| Registration | `herdHealthToolEntries` order 94.2 | `animalCareToolEntries` (`husbandry_task`, order 90, phase M/A/E) | `manage_livestock` (order 81) action table → `callVetLivestock` (`registry-livestock-husbandry.ts:1628`) |
| Availability | `livestock` domain, herd > 0 | `livestock` domain, herd > 0 | `livestock` domain, herd > 0 |
| Requires schedule / due | **Yes** — `vet` task must be scheduled and `taskIsDue` true | No | No |
| Cost | 2,500c (`HEALTH_TASKS.vaccinate.costCents`) | 5,000c (`CARE_TASK_SPECS.vaccinate.costCents`) | 8,000c × vet reputation fee multiplier |
| Pathogen | **hard-coded** `'respiratory'` (`HEALTH_TASKS.vaccinate.pathogen`); no `pathogen` arg in schema (PHH-5) | `pathogen` arg (default `'respiratory'`), schema admits it | n/a — does not vaccinate; clears disease |
| Cold-chain roll | `uniform(seed,'health.treatment',day,night/health/<herd>:vaccinate)` vs `vaccineEfficacy(state)` | `uniform(seed,'livestock',day,'vaccine:<herd>:<year>')` vs `vaccineEfficacy(state)` | n/a |
| Efficacy recorded on the dose | `vaccinateHerd(..., efficacy)` stores the actual potency (`vaccinationCoverageFor` multiplies by it) | `vaccinateHerd(candidate, pathogen, clock)` **without** efficacy ⇒ stored as 1.0 even after a degraded cold chain (PHH-15) | n/a |
| Care ledger | `recordCareTask(...,'vaccinate')` (+1 health once/day) | `recordCareTask(...,'vaccinate')` (+1 health once/day) | **no** `recordCareTask` call ⇒ `lastVetDays` not refreshed (PHH-11) |
| Duplicate protection | `taskIsDue` (bypassable by reschedule, PHH-12); `vaccinateHerd` 30-day minimum interval | `vaccinateHerd` 30-day minimum interval (returns herd unchanged — but the 5,000c is still charged and OK returned) | refused at full health unless disease present; reportable disease refused with `REPORTABLE_DISEASE_HOLD` |
| Ledger | debit `veterinary`, credit `cash` | debit veterinary/professional fees, credit `cash` (plus crew wages if chore) | debit `veterinary`, credit `cash` |
| Result / observation | task result, `vaccinations` record, `HEALTH_DIAGNOSTIC` notice | `vaccinatedPathogen`, `vaccineEfficacy`/`vaccineEffective` in result; no notice | cleared disease in result; no vaccination record |
| Downstream consumer | `vaccinationCoverageFor` → `advanceHerdDisease` annual risk (pathogen-matched) | same (via `vaccinations`) | `clearHerdDisease` removes active disease/quarantine |

## Source trace highlights

- `vaccinateHerd` (`src/farmbench/engine/livestock-disease.ts:410`) matches
  `record.pathogen === pathogen`, requires
  `now - absoluteDay(record.yearIndex, record.day) >= VACCINATION_MIN_INTERVAL_DAYS`
  (30), stores `expiresYearIndex = clock.yearIndex + 1`,
  `expiresDay = clock.day`, `efficacy = boundedEfficacy(efficacy)`, and keeps
  only the last `MAX_HERD_VACCINATIONS` (5) records.
- `vaccinationCoverageFor` (`livestock-disease.ts:129`) counts unexpired,
  pathogen-matching records at `VACCINATION_COVERAGE_PER_DOSE` (0.25) each,
  multiplied by the record's stored efficacy, capped at 1.
- `advanceHerdDisease` (`livestock-disease.ts:220`) computes
  `annualRisk = 0.02 * housingRisk * (0.5 + density) * (1 - vaccinationCoverage)
  * programmeMultiplier * max(1, introductionMultiplier)` and converts it to a
  nightly probability. `healthCoverageRiskFactor` halves risk at full coverage.
- The `reportable` guard in `callVetLivestock`: a reportable pathogen cannot be
  cleared by a routine vet visit (`REPORTABLE_DISEASE_HOLD`), and the fee is not
  charged; otherwise a vet script is required (`VET_SCRIPT_REQUIRED`).

## Evidence matrix

| Check | Result | Evidence |
|---|---|---|
| Pathogen matching | Yes — exact string match; programme route only ever writes `respiratory` (PHH-5) | `source-verified` |
| Minimum 30-day interval | Yes in `vaccinateHerd`, but avoids the charge in the programme route only via the task gate; husbandry route re-charges | `source-verified` |
| Expiry / year boundary | Yes — expires one crop year after the dose | `source-verified` |
| Efficacy authority | Programme route records true efficacy; husbandry route stores 1.0 (PHH-15) | `source-verified` |
| Duplicate doses | Prevented by `vaccinateHerd`; the programme route's reschedule bypass allows an early paid re-run (PHH-12) | `source-verified` |
| Care ledger writes | Programme + husbandry yes; `call_vet` no (PHH-11) | `source-verified` |
| Disease-risk consumer | `vaccinationCoverageFor` → `advanceHerdDisease` (live, Night) | `source-verified` |
| Vet route clears disease | Yes, except reportable pathogens | `source-verified` |

## Findings

PHH-5 (Medium), PHH-11 (Low), PHH-12 (Medium), PHH-15 (Low).

