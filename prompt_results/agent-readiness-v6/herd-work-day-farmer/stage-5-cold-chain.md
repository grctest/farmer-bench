# Stage 5 - Cold chain

Goal: `advanceHerdWorkNight` warming the fridge without power into `vaccineEfficacy`, then compare `husbandry_task task=vaccinate`, `run_herd_diagnostic kind=vaccinate` and `manage_herd_work action=status`. There is no public `manage_fridge` action; prove how grid/generator state reaches efficacy and how power is recovered.

## Fixed setup

Seed `1`, `realism_v1`, canonical opening, 365 days. No probe run: runtime not re-probed.

## Evidence matrix

| Gate | Evidence | Class |
|---|---|---|
| Night pass | `src/farmbench/engine/labor-system.ts#runNightDomainPasses` calls `advanceHerdWorkNight(next, clock, seed)` (`:560`), reached owned-only (`:643`) and with crew (`:1195`) | source-verified |
| Fridge physics | `checkVaccineFridge` (`src/farmbench/engine/herd-work.ts:590-612`): powered -> 4-6 C; unpowered -> `min(20, temp + 4)`; excursion when temp >= `VACCINE_FRIDGE_EXCURSION_C` (9) | source-verified |
| Seam creation | `advanceHerdWorkNight` (`:614-628`) returns early only when powered and no seam; an outage materializes the seam | source-verified |
| Power state | `powerAvailable(state)` (`src/farmbench/engine/power-system.ts:236`) is grid-up or automatic-transfer generator with fuel; grid outage is reported/advanced by `reportGridOutage`/`advancePowerNight` | source-verified |
| Efficacy read | `src/farmbench/engine/vaccine-efficacy.ts#vaccineEfficacy` (`:6-9`) = `max(0, 1 - excursions*0.1)`, re-exported by `herd-work.ts:35`; status `tools/registry/herd-work.ts:234` | source-verified |
| Vaccination consumer 1 | `husbandry_task task=vaccinate` (`src/farmbench/tools/registry/animal-care.ts:600-627`): cold-chain roll against efficacy; only an effective roll writes `vaccinateHerd` | source-verified |
| Vaccination consumer 2 | `run_herd_diagnostic kind=vaccinate` (`src/farmbench/engine/herd-health-programme.ts:316-356`): same roll, then `vaccinateHerd(..., efficacy)` | source-verified |
| Excursion writers | only `checkVaccineFridge` (`herd-work.ts:608`); no other writer in `src/` | source-verified |
| Recovery path | none - no action resets `fridgeExcursions` or replaces vaccine stock; powered nights only stop new excursions | source-verified |
| Exhaustion arithmetic | from 4 C, excursions begin on the second unpowered night (4->8 no, 8->12 yes) and continue; by ~11 unpowered nights efficacy reaches 0 | source-verified |
| Power recovery | generator purchase/refuel and grid restoration are public paths (`buy_machine`, `refuel_generator`, `report_grid_outage`), but they do not restore efficacy | source-verified |

## Trace

Night -> `runNightDomainPasses` -> `advanceHerdWorkNight` -> `checkVaccineFridge` -> `HerdWorkState.fridgeTempC`/`fridgeExcursions` -> `vaccineEfficacy` -> both vaccination handlers' cold-chain roll -> `vaccinateHerd` or no record. Grid/generator state reaches efficacy only through the fridge temperature. A 30-day outage (`MAX_OUTAGE_DAYS`) or repeated outages permanently zero vaccination while the status tool keeps advertising the degraded efficacy with no enabling tool that can fix it (F-HW-01).

## Verdict

One-way ratchet (High, source-verified). The chain is wired, but it has no recovery, so a reachable power failure permanently kills the persona's core capability.
