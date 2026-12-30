# Stage 4 — Weather and thermal (good and bad)

**Verdict:** Partially functional (source-verified; no runtime probe).

## Evidence matrix

| Gate | Detail | Source symbol | Evidence |
|---|---|---|---|
| Thermal path applies | `heatFactorForHerd({ speciesId: herd.speciesId, tMaxC, ... })` runs for every herd at `tMaxC >= 32` | `engine/livestock-tick.ts` (~line 261) | source-verified |
| Species heat recovery | `SPECIES_HEAT_RECOVERY_SHARE.guardian_dog = 0.4` | `engine/livestock-ration.ts` | source-verified |
| Density factor | `densityRatio = herd.head / HERD_HOUSING_CAPS[species]` → 4/4 = 1 for a full dog yard | `livestock-tick.ts` | source-verified |
| Cold path | `coldStressIndex` + `shelterThermalRelief(herd.shelterKind).coldFactor` | `livestock-tick.ts` (~line 244) | source-verified |
| Shelter lever | `manage_livestock action=shelter` sets `herd.shelterKind` (`open`/`windbreak`/`shelter`/`barn`) | `tools/livestock` shelter handler | source-verified |
| Yard shelter | **Not wired:** `yardSiting.sheltered` is ignored by the thermal tick; buy and `repair_yard` do not set `shelterKind` | `livestock-tick.ts`; `species-husbandry.ts` | source-verified |
| Health/working capacity | Thermal penalties feed `thermalHealthPenalty`/`thermalMortality`; below 40% health `guardianWalkReduction` → 0 (full at 70%) | `livestock-tick.ts`; `species-husbandry.ts#guardianWalkReduction` | source-verified |
| Observation | `get_herd_status` publishes `thermal` (THI, wind chill, heat danger); `speciesChoreAlerts` publishes yard siting deficiencies | `tools/registry/foundation.ts#herdStatus`; `species-husbandry.ts#speciesChoreAlerts` | source-verified |

## Trace

Day/Night tick → weather (tMaxC, tMinC, humidity, wind) → `heatFactorForHerd` /
`coldStressIndex` → `thermalHealthPenalty` → health `healthPct` and mortality;
`thermal` is exposed on the herd status. A heat-stressed or cold-stressed dog loses
health, and once health falls below 40% `guardianWalkReduction` returns 0, so its
protective effect is lost through persisted state.

Best practice (shelter + water) should reduce thermal stress. `manage_livestock
action=shelter` does (via `shelterKind`). However the guardian-dog-specific
`sheltered` flag created by purchase/`repair_yard` does **not** feed
`shelterThermalRelief` / `mitigateThermalLoad`.

## Gaps

- **GD-05 (Medium):** a "sheltered" guardian yard (`yardSiting.sheltered: true`)
  gets no heat/cold relief unless the agent also calls
  `manage_livestock action=shelter`; the yard alert implies `repair_yard` fixes
  shade/shelter.
- Cold/heat alerts are generic herd alerts; there is no guardian-specific thermal
  warning before health loss beyond the general thermal readout.
