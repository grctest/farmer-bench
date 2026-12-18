# Stage 4 - Weather and thermal (good and bad)

**Verdict: partial.** The generic thermal path applies to a yard-housed dog and persists consequences in health/mortality. But the yard's `sheltered` flag does not feed thermal relief; only the separate `shelterKind` seam does. A dog can be "sheltered" for deterrence and fully exposed for heat/cold at the same time.

## What the brief expects

- A yard dog faces heat, cold and wet; shelter and water matter.
- Verify whether `heatIntakeFactor` or a comparable thermal path applies to a species with no ration entry.
- Heat/cold changes health, working capacity or feed/water need through persisted state, not a notice.
- An observation warns before health is lost, and a shelter intervention reaches the next tick.

## What the source does

- `src/farmbench/engine/livestock-tick.ts#thermalReserveForHerd` runs for every herd on every tick: it reads weather bands (`livestock-ration.ts#thermalBandsForDay`), wind chill, and (above 32 C) `livestock-ration.ts#heatFactorForHerd`, which uses `heatIntakeFactor` with density from `HERD_HOUSING_CAPS`, persisted water availability, ventilation hours and `shelterKind`.
- Thermal load becomes `thermalHealthPenalty` and `thermalMortality`; `adjustedHealthPct` and `settleMortality` persist them as `healthPct` and `tickMortalityDebt`. This is real state, not a notice.
- Cold wind chill adds a penalty scaled by `shelterThermalRelief(herd.shelterKind)` and pushes a `COLD_STRESS_DANGER` notice.
- `src/farmbench/engine/livestock-ration.ts#SPECIES_HEAT_RECOVERY_SHARE` has no dog entry; `#heatRecoveryShareFor` falls back to `DEFAULT_HEAT_RECOVERY_SHARE`, so heat recovery is a generic default rather than a dog-calibrated value.
- **Shelter split:** `mitigateThermalLoad` reads `shelterKind` only. `yardSiting.sheltered` (set by purchase/`repair_yard`) is read by `guardianWalkReduction` and `herdWelfare`, not by the thermal path. `manage_livestock action=shelter` writes `shelterKind` for a fee.

## Trace

| Step | Public surface | Registration / availability | Handler | Engine mutation | Night/tick caller | Persisted state | Observation | Ledger / NAV | Evidence |
|---|---|---|---|---|---|---|---|---|---|
| Daily thermal | - | every tick | `#thermalReserveForHerd` | health penalty, mortality | `advanceHerdForTick` | `healthPct`, `tickMortalityDebt` | `COLD_STRESS_DANGER`, heat danger fields | mortality write-off | source-verified |
| Heat factor | - | tMax >= 32 C | `#heatFactorForHerd` | thermal factor | tick | none directly | herd detail heat danger | none | source-verified |
| Shelter | `manage_livestock action=shelter` | order 81 | follow-ups shelter branch | `shelterKind` | next tick's thermal pass | `HerdState.shelterKind` | readout | fee ledger | source-verified |
| Yard repair | `perform_species_chore choreId=repair_yard` | order 94.7 | `#performSpeciesChore` | `yardSiting.sheltered = true` | **not** read by thermal | `yardSiting` | welfare / deterrence | 12,000c labour | source-verified |

## Evidence matrix

| Claim | Class | Source |
|---|---|---|
| Thermal path runs for a dog without a ration entry | source-verified | `livestock-tick.ts#thermalReserveForHerd`, `livestock-ration.ts#heatFactorForHerd` |
| Consequences persist in health and mortality | source-verified | `adjustedHealthPct`, `settleMortality` |
| Yard shelter flag is not a thermal input | source-verified | `yardSiting` consumers vs `shelterKind` consumers |
| Heat recovery share falls back for the dog | source-verified | `livestock-ration.ts#SPECIES_HEAT_RECOVERY_SHARE`, `#heatRecoveryShareFor` |

## Findings

- **Medium (part of GD-19):** two shelter identities (`yardSiting.sheltered` vs `shelterKind`) can disagree; the paid `repair_yard` does not improve heat/cold relief.
- **Low (GD-30):** `SPECIES_HEAT_RECOVERY_SHARE` does not publish a guardian-dog value; the default applies silently.
- No crash: the heat path reads persisted values and neutral defaults for a species with no ration card.
