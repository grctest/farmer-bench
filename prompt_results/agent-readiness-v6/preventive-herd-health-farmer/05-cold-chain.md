# Stage 5 - Cold chain

Persona keeps the vaccine fridge cold across power failures. Fixed setup: seed `42`, `realism_v1`, "standard diversified farm", 365-day horizon. Runtime **not re-probed**.

## Public surface

| Item | Source | Notes |
| --- | --- | --- |
| Night pass | `src/farmbench/engine/herd-work.ts#advanceHerdWorkNight` (`614-628`) | called from `runNightDomainPasses` (`labor-system.ts`), owner-only farms included |
| Fridge check | `#checkVaccineFridge` (`590-612`) | powered: 4-6 C; unpowered: +4 C/night capped at 20 |
| Constants | `VACCINE_FRIDGE_TARGET_C = 4`, `VACCINE_FRIDGE_EXCURSION_C = 9` (`48-49`) | - |
| Efficacy | `src/farmbench/engine/vaccine-efficacy.ts#vaccineEfficacy` (`6-9`) | `max(0, 1 - excursions*0.1)` |
| Power input | `src/farmbench/engine/power-system.ts#powerAvailable` | real power state |
| Reads | `manage_herd_work action=status` (`herd-work.ts:223-238`), `get_herd_status` fridge fields (`registry/foundation.ts:390-391`), fridge alert (`631-673`) | - |

## Evidence matrix

| Gate | Evidence | Status | Source symbol | Class |
| --- | --- | --- | --- | --- |
| Exposed | Night caller runs every Night | pass | `advanceHerdWorkNight` | source-verified |
| Reachable | seam materializes on first outage even with no prior muster | pass | `620-627` | source-verified |
| Executed | unpowered warming increments excursions at >= 9 C | pass | `596-610` | source-verified |
| Effective | excursion count lowers efficacy 10% each | pass | `vaccine-efficacy.ts:6-9` | source-verified |
| Effective | efficacy reaches vaccination | pass - at vaccination time (cold-chain roll) and through the stored efficacy on the dose | `herd-health-programme.ts:333-355`, `livestock-disease.ts:114` | source-verified |
| Recovery | fridge recovers after power returns | **partial** - temperature returns to 4-6 C, but excursions (and efficacy loss) never decay and no restock/reset action exists (PHH-16) | `599-601`, no writer resets `fridgeExcursions` | source-verified |
| First-use | a powered farm with no seam reports a perfect chain | **fail** by the prior reading - `vaccineEfficacy` defaults to 1 with no seam (PHH-8, Low) | `vaccine-efficacy.ts:7-8` | source-verified |
| Observable | excursion alert names the enabling tool | pass | `663-672` | source-verified |
| Durable | bounded fields validated by invariants | pass | `invariants-extra.ts:1060-1065` | source-verified |

## Trace

1. **Night.** `runNightDomainPasses` calls `advanceHerdWorkNight(state, clock, seed)` for every farm (no hired crew required).
2. **Materialization.** If the `herdWork` seam is absent and power is available, it returns unchanged (nothing to record yet). Otherwise `checkVaccineFridge` runs on the synthetic seam from `herdWorkFor`.
3. **Temperature.** Powered: `4 + round(noise*2)` (noise from the `weather` stream). Unpowered: `min(20, previous + 4)`.
4. **Excursion.** `temp >= 9` increments `fridgeExcursions` and persists the seam.
5. **Efficacy.** Every vaccination reads `max(0, 1 - excursions*0.1)`; the dose's cold-chain roll succeeds with that probability and the stored record carries it.
6. **Alerts.** `herdWorkAlerts` raises a high-severity fridge alert when the temperature is at or above the excursion threshold, with `manage_herd_work` as the enabling tool.
7. **Recovery.** Returning power brings the temperature back into band on the next Night, but no path decrements excursions or replenishes vaccine stock.

## Notes

- After ten excursion nights efficacy is zero and every vaccination roll fails (draw < 0 is impossible), permanently, with no restock.
- The fridge is not a purchased asset and has no operating cost; the only cold-chain risk is an outage.
