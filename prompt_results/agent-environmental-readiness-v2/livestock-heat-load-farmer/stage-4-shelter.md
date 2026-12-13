# Stage 4 - Shelter mitigation

Goal: `shelterThermalRelief`, `mitigateThermalLoad` and shade/cooling actions actually
mutate herd state and cut the thermal load.

## What works

- `shelterThermalRelief(shelterKind)` is a closed table: open - no relief; barn - heat 0.5,
  cold 0.1; shelter - 0.6/0.35; windbreak - 0.8/0.6; unrecognised - no relief. The note is
  published.
- `mitigateThermalLoad` splits the day's health penalty into a heat leg (when
  `tMaxC >= 32`) and a cold leg, scales each by its relief, scales mortality by the smaller
  factor, and reports `relieved` plus a note. `thermalReserveForHerd` applies it before the
  intake multiplier and pushes a `THERMAL_SHELTERED` notice on Night.
- `heatFactorForHerd` also recovers a species-specific share of intake loss under shelter
  or when sheep are shorn (`SPECIES_HEAT_RECOVERY_SHARE`), so the same shelter works on
  both the health and appetite legs.
- The shelter action is real and priced: `manage_livestock action=shelter` charges
  open 0 / windbreak 8,000 / shelter 22,000 / barn 60,000 cents (once, when changed),
  refuses insufficient funds, posts repairs/cash, and persists `herd.shelterKind`.
- The microclimate action charges for changes: brooder 3,000, airflow 4,000, creep
  2,000, predator proofing 5,000 cents; `airflowHours` is persisted as
  `herd.ventilationAirflowHours`.

## What is broken or missing

- **Ventilation relief has no operating cost and no power gate.** `heatIntakeFactor`
  adds up to +0.12 for airflow, but no Night pass charges electricity for those hours and
  a grid outage does not zero the relief. Only the one-time 4,000-cent setup fee exists,
  so sustained airflow is strictly better than a paid shelter after the first change.
  See HL-06.
- Shelter relief is capped by the species recovery share and never zeroes the heat leg
  for non-barn species; a barn still leaves 50% of the heat penalty. That is a design
  choice, not a bug, but the agent is not told the residual.
- `mitigateThermalLoad` is skipped when `thermalHealthPenalty <= 0`, so on a humid day
  below the health band but above the intake band, shelter changes appetite only through
  `heatFactorForHerd`, not the health/mortality leg.
- The cooling inventory is a single enum: there is no fan, sprinkler or shade-cloth asset
  with capacity, failure or energy state beyond `shelterKind` + `airflowHours`.

## Evidence

`src/farmbench/engine/livestock-ration.ts#shelterThermalRelief` (1173-1214),
`#mitigateThermalLoad` (1065-1094), `#heatFactorForHerd` (1011-1048),
`src/farmbench/engine/livestock-tick.ts#thermalReserveForHerd` (236-302),
`src/farmbench/tools/livestock/registry-livestock-followups.ts#shelterFollowup`
(967-1036), `src/farmbench/tools/livestock/registry-livestock-husbandry.ts`
(1200-1280).
