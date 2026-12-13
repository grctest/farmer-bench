# Verification matrix - cold-chain vaccine farmer

Evidence classes: **SV** = source-verified by reading the named file/symbol; **NR** = runtime
behavior not re-probed in this audit (no app, dispatcher or provider was run).

| # | Claim | Class | Evidence |
|---|---|---|---|
| 1 | Fridge warms by 4 C per unpowered Night, capped at 20 C | SV/NR | `src/farmbench/engine/herd-work.ts#checkVaccineFridge` |
| 2 | Excursion counted at >= 9 C | SV/NR | `herd-work.ts#VACCINE_FRIDGE_EXCURSION_C`, `#checkVaccineFridge` |
| 3 | Efficacy = `max(0, 1 - excursions*0.1)`, zero at 10 | SV | `src/farmbench/engine/vaccine-efficacy.ts#vaccineEfficacy` |
| 4 | Fridge pass runs every Night on all farms | SV | `src/farmbench/engine/labor-system.ts#runNightDomainPasses` line 560 |
| 5 | Generator/power state reaches the fridge | SV | `herd-work.ts#checkVaccineFridge` -> `src/farmbench/engine/power-system.ts#powerAvailable` |
| 6 | Outage remaining is decremented before the fridge pass | SV | `src/farmbench/engine/automation.ts` line 806 in `scheduler`, before `labor` in `src/farmbench/engine/tick.ts#CANONICAL_SYSTEM_ORDER` |
| 7 | Fridge seam persisted and validated | SV | `herd-work.ts#HerdWorkState`; `src/farmbench/engine/state/invariants-extra.ts#assertHerdWorkState` |
| 8 | Programme vaccination writes a record only on a passing cold-chain roll | SV | `src/farmbench/engine/herd-health-programme.ts#runHealthDiagnostic` lines 323-356 |
| 9 | Direct-care vaccination writes a record only on a passing roll | SV | `src/farmbench/tools/registry/animal-care.ts` lines 596-628 |
| 10 | Failed programme dose still marks the task complete | SV | `herd-health-programme.ts` lines 275-288, 358-363 |
| 11 | Failed dose still grants care health +1 | SV | `src/farmbench/engine/care.ts#recordCareTask`, `#CARE_TASK_SPECS.vaccinate.healthDelta` |
| 12 | Programme coverage counts the failed dose as done for 365 days | SV | `herd-health-programme.ts#healthProgrammeCoverage`, `src/farmbench/engine/livestock-disease.ts#programmeCoveragePct` |
| 13 | Programme coverage halves disease risk | SV | `livestock-disease.ts#advanceHerdDisease`; `src/farmbench/engine/livestock-health.ts#healthCoverageRiskFactor` |
| 14 | Direct-care path stores efficacy 1 by default | SV | `animal-care.ts` line 619; `livestock-disease.ts#vaccinateHerd` default parameter |
| 15 | `get_herd_health_status` publishes farm-wide coverage | SV | `src/farmbench/tools/registry/herd-health.ts` line 160 |
| 16 | Unprotected herd takes the real infection/mortality path | SV/NR | `src/farmbench/engine/livestock-tick.ts#advanceHerdForTick` line 1108; `livestock-tick-helpers.ts#diseasePenalties`, `#settleMortality` |
| 17 | Quarantine blocks sale | SV | `src/farmbench/engine/livestock-health.ts#checkLivestockSaleAllowed`; `livestock-cohorts.ts#saleGateForHerd` |
| 18 | Head loss moves herd NAV once | SV | `src/farmbench/engine/zone-observability.ts#livestockNavValueCents`; `lat.md/scoring.md#Single-authority valuation adjustments` |

## Not re-probed

- Actual excursion counts over a 365-day run with a fixed seed.
- Exact infection draws and realized head loss for a vaccinated-versus-failed cohort.
- Terminal NAV delta of the tactic.

These require executing the engine; this audit is source-only per the overnight batch rules.
