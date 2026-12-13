# Stage 4 - Husbandry (calving, procedures, shearing)

Persona manages calving risk and routine procedures gently. Fixed setup: seed `42`, `realism_v1`, "standard diversified farm", 365-day horizon. Runtime **not re-probed**.

## Public surface

| Item | Source | Notes |
| --- | --- | --- |
| `manage_livestock action=assist_birth` | `registry-livestock-husbandry.ts#assistBirthLivestock` (`762-...`) | jack/vet/section, state-derived skill |
| `manage_livestock action=parturition|calving` | `#parturitionLivestock` (`1460-1575`) | manual delivery |
| `manage_livestock action=breed` | `#breedLivestock` (`221-671`) | dystocia advisory |
| Night calving | `livestock-tick.ts:787-793,1780-1862`; `#dystociaAtCalving` (`livestock-tick.ts:977`) | authoritative |
| `dystociaRisk` | `livestock-ration.ts` (used `husbandry.ts:651`, `registry-livestock-husbandry.ts:576,801`) | pure |
| Routine procedures | `routine-husbandry.ts#applyRoutineProcedure`, `husbandryProcedureScore` | welfare component |
| `husbandry_task task=shear` | `animal-care.ts:633-651` -> `applyWoolClip` (`livestock-husbandry.ts:2037-...`) | annual guard |
| Shearing relief | `shearingYield`, `shearReliefActive` (`livestock-tick.ts:278`, `husbandry.ts:242`) | heat relief |

## Evidence matrix

| Gate | Evidence | Status | Source symbol | Class |
| --- | --- | --- | --- | --- |
| Exposed | all reachable through the open action/task surface | pass | `livestock.ts:88-101` | source-verified |
| Reachable | assist requires bred within 7 days of gestation; methods validated | pass | `777-800` | source-verified |
| Authority | assist skill from the assigned worker, not the caller | pass | `810-815` | source-verified |
| Effective | assist outcomes (calf saved/lost, dam penalty) priced by method and risk | pass | `832-858` | source-verified |
| Effective | Night dystocia applies at calving | pass | `livestock-tick.ts:977,...` | source-verified |
| Effective | one calving authority | **fail** - manual `parturition` and `assist_birth` bypass the Night loss roll, fractional litter accumulator and swine farrowing stamp (WP-07) | `parturitionLivestock:1500-1544`, `assistBirthLivestock:868-885` vs `advanceHerdGestation:296-344` | source-verified |
| Effective | shearing relief lowers heat stress | pass | `shearReliefActive` | source-verified
| Guard | one wool clip per herd per year | pass - year stamp and lot id guard (`2056-2062`) | source-verified |
| Effective | procedure history moves welfare and sale multiplier | pass | `husbandryProcedureScore`, `procedureSaleMultiplier` (`livestock-welfare.ts:234-240`) | source-verified |
| Settled | assist fee and procedure costs post once | pass | `859-867`, routine handler | source-verified |

## Trace

1. **assist_birth.** Requires a bred herd inside the final week; validates jack/vet/section; derives `operatorSkill = routineOperatorSkill(state, operatorId)` clamped 0..1; charges the method fee; resolves the calf outcome with a seeded draw against `dystociaRisk.jackLossProbability * (2 - skill)` (section always saves the calf at a dam health cost); writes the birth and reopens the herd.
2. **parturition.** Requires `daysBred >= gestation`, then uses `advanceGestation(daysBred-1)` to calve immediately, adds the rounded litter, and records a birth movement.
3. **Night.** `advanceHerdGestation` is the authoritative clock; at calving it rolls gestation loss, then `dystociaAtCalving` may lose the calf, and `recordHerdBirth` stamps colostrum and the farrowing date.
4. **Procedures.** `applyRoutineProcedure` records the procedure and its complications; `husbandryProcedureScore` feeds the welfare score and `procedureSaleMultiplier`.
5. **Shearing.** `applyWoolClip` refuses a second clip in the same year and an existing wool lot, mints one wool lot, consumes collectable wool units and stamps the shear date, which activates heat relief.

## Notes

- Three calving authorities write births with different settlement (Night, parturition, assist_birth); only the Night path rolls gestation loss and carries the litter remainder.
- The assist method ladder is priced and deterministic by method; only `jack` carries risk.
