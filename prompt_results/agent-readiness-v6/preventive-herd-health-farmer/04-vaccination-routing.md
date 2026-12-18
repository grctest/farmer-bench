# Stage 4 — Vaccination routing

Persona question: compare `run_herd_diagnostic kind=vaccinate`, `husbandry_task task=vaccinate` (animal-care) and `manage_livestock action=call_vet`; verify pathogen/efficacy records, cold-chain roll, duplicate vaccination/charges, care-ledger writes and actual disease-risk consumers.

**Stage verdict:** the three routes are live but inconsistent in pathogen control, gate strength and care stamping. All claims **source-verified**.

## Evidence matrix

| Route | Pathogen | Efficacy / cold-chain roll | Care ledger | Cost | Gate | Class |
| --- | --- | --- | --- | --- | --- | --- |
| `run_herd_diagnostic kind=vaccinate` | fixed `respiratory` from `HEALTH_TASKS.vaccinate.pathogen` (`herd-health-programme.ts` 30) | materializes herdWork seam if absent (321–330), `vaccineEfficacy(nextState)` (331), roll on `health.treatment` stream (332–344), effective only if roll < efficacy; efficacy stamped into record via `vaccinateHerd(...,efficacy)` (347–352) | `recordCareTask` with care task `vaccinate` (356–361, map at 61–68) | 2500c engine-owned vet/cash posting (362–378) | skill ≥0.4, due gate, cash; skill from state not caller (229–260) | source-verified |
| `husbandry_task task=vaccinate` (`animal_care`) | caller `pathogen` string, default `respiratory` (`animal-care.ts` 621) | `vaccineEfficacy(state)` (622) with roll on `livestock` stream (625–632); effective path calls `vaccinateHerd` **without** efficacy arg → defaults to 1 (639–643) | `recordCareTask(wagePaid, herdId, rawTask, clock)` at 603 — care task `vaccinate` stamped | chore wage cost per `CARE_TASK_SPECS` | routine chore gates | source-verified |
| `manage_livestock action=call_vet` | none — clears active disease only (`call-vet.ts` 72, `clearHerdDisease`) | none | **no `recordCareTask` call anywhere in `call-vet.ts`** | FEE_CENTS 8000 × reputation multiplier (21, 45–53) | requires `issue_vet_script` first (31–37); rejects healthy herd (38–44) | source-verified |

## Evidence matrix — records, duplicates, consumers

| Claim | Evidence | Class |
| --- | --- | --- |
| One dose grants 25% coverage, min 30 days between same-pathogen doses, record expires 1 year, latest five kept | `VACCINATION_COVERAGE_PER_DOSE = 0.25` (`livestock-disease.ts` 82), `VACCINATION_MIN_INTERVAL_DAYS = 30` (79), `vaccinateHerd` expiry `yearIndex+1` (381–382) and `.slice(-5)` (387) | source-verified |
| Duplicate doses within 30 days are refused | `recentlyDosed` guard in `vaccinateHerd` (369–376) returns herd unchanged; no extra charge occurs because charge is in the caller, not here | source-verified |
| A failed cold-chain roll writes **no** vaccination record | `if (effective) { updatedHerd = vaccinateHerd(...) }` (`herd-health-programme.ts` 346–353); `vaccinationCoverageFor` counts only live/unexpired/effective records (97–123) | source-verified |
| Vaccination records genuinely reduce infection risk | `advanceHerdDisease` computes `vaccinationCoverageFor(herd, pathogen, ...)` and multiplies `(1 - vaccinationCoverage)` into `annualRisk` (`livestock-disease.ts` 226–231 for ongoing disease, 277–294 for new infection) | source-verified |
| Only respiratory is vaccinable through the programme tool; disease draws rotate across 4 (or 5 for dairy) pathogens | `HEALTH_TASKS.vaccinate.pathogen = 'respiratory'` (30); `pathogensForHerd` (72–76) = `HERD_PATHOGENS` (respiratory, enteric, mastitis, lameness — 15–20) plus HPAI for dairy; new infection picks `pathogens[Math.abs(day + herd.id.length) % length]` (273–276) | source-verified |
| Programme re-vaccination is locked to 365 days via `allowEarly` being schema-unreachable | `HEALTH_TASKS.vaccinate.intervalDays = 365` (28); `taskIsDue` completion branch (426–439); `allowEarly` absent from schemas (see 02-scheduling.md) | source-verified |
| Alternate animal-care route stamps care but does not stamp efficacy into the record | `recordCareTask` at 603; `vaccinateHerd(candidate, pathogen, state.clock)` (639–643) uses default `efficacy = 1` (`livestock-disease.ts` 365) despite computing a cold-chain roll — a cold-chain failure blocks the dose entirely, but a success records full efficacy regardless of the computed value | source-verified |
| `call_vet` does not stamp care ledger | `call-vet.ts` has no `recordCareTask` import/call (full file 1–100); contrast `animal-care.ts` 603 | source-verified (PHH-11 still open) |

## Complete trace

- **Public tool/action + schema:** `run_herd_diagnostic(herd_id, kind='vaccinate')`; `animal_care/husbandry_task(task='vaccinate', pathogen?)`; `manage_livestock(action='call_vet')` with `issue_vet_script(kind='vet_visit')` prerequisite.
- **Registration & availability predicate:** health route order 94.2 `M/A/E` livestock-gated (`herd-health.ts` 51–61); animal-care entries in `animalCareToolEntries` (`animal-care.ts` 2370+); `call_vet` advertised in `MANAGE_LIVESTOCK_ACTIONS` (`registry-livestock.ts` 243, 3621) routed through `manageLivestockHusbandry` (`LIVESTOCK_ACTION_HANDLERS` at 1597).
- **Handler:** `herd-health.ts` 62–131; `animal-care.ts` 595–648; `call-vet.ts` 23–100.
- **Engine mutation:** `vaccinateHerd` writes `herd.vaccinations`; `clearHerdDisease` + `healthPct +10` in call-vet; care ledger via `recordCareTask`.
- **Scheduler/Night caller:** vaccination is synchronous at tool call; cold-chain counter is Night-driven only (`advanceHerdWorkNight` — see 05-cold-chain.md).
- **Persisted state & invariants:** `HerdVaccinationRecord` validated by `invariants-livestock.ts` 27–49 (≤5 records, dates, efficacy ∈[0,1]); health task cap/result by `invariants-extra.ts` 612–631.
- **Observation/alert:** `vaccinatedPathogen`/`vaccineEfficacy`/`vaccineEffective` returned in tool data (`animal-care.ts` 848–853; `herd-health-programme.ts` vaccineData 314–345); coverage read via `get_herd_health_status`.
- **Ledger/NAV settlement:** health route vet 2500c; call-vet 8000c×reputation; animal-care chore wage cost; all balanced vet/cash or wage postings; no caller-controlled price.
- **Exact source symbols:** `runHealthDiagnostic`, `vaccinateHerd`, `vaccinationCoverageFor`, `vaccineEfficacy`, `pathogensForHerd`, `advanceHerdDisease`, `callVetLivestock`, `recordCareTask`, `clearHerdDisease`.
- **Evidence class:** source-verified, no runtime probe.

## Notes / gaps

- PHH-13 (High): the persona's primary vaccination tool can only protect against `respiratory`, one of four (five for dairy) rotating pathogens, and is locked to a 365-day repeat that yields at most 25% coverage for that one pathogen. A "never-sick herd" cannot be achieved through the advertised diagnostic tool alone.
- PHH-11 (Low, still open per prior notes): `manage_livestock action=call_vet` never touches the care ledger, so `daysSinceVet`/`careStatus` do not reflect a vet visit made through this route.
- Source-verified inconsistency: the animal-care vaccinate route computes `efficacy` but writes a vaccination record with full efficacy 1 on success (it only uses efficacy as a pass/fail roll). The programme route correctly stamps the computed efficacy into the record. This makes the two routes' disease-risk effects differ for the same cold-chain state.
