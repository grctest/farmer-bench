# Stage 4 — Shelter mitigation

Do `shelterThermalRelief` and `mitigateThermalLoad` actually mutate herd state?

## What works

- `shelterThermalRelief` (`src/farmbench/engine/livestock-ration.ts:1173-1214`) maps the persisted seam to relief: `open` = no relief; `barn` = heat 0.5 / cold 0.1; `shelter` = 0.6 / 0.35; `windbreak` = heat 0.8 / cold 0.6 (cold leg; corrected in the enhancement pass from the original 0.45). It is pure and gated on `applied`.
- `mitigateThermalLoad` (`livestock-ration.ts:1065-1094`) splits the tick penalty into a heat leg (`tMaxC >= healthOnsetC`) and a cold leg, scales each by the matching relief, cuts mortality by `min(heatFactor, coldFactor)`, and returns a `relieved` flag and note.
- The tick consumes the result immediately: `thermalMortality`/`thermalHealthPenalty` are reassigned from `relief` (`src/farmbench/engine/livestock-tick.ts:253-260`) before mortality and health settlement.
- `heatFactorForHerd` also applies shelter relief to the intake loss and returns a `reliefNote` (`livestock-ration.ts:1035-1047`), and `herdDiscipline` uses that path (`livestock-husbandry.ts:228-249`).

## What is missing or weak

- `mitigateThermalLoad` returns early when `thermalHealthPenalty <= 0` (`livestock-ration.ts:1072`), so a day with positive `thermalMortality` but zero health penalty gets no shelter relief on mortality. In current bands mortality always comes with health > 0, but the guard is an implicit coupling.
- Relief is applied to two separate computations (intake in husbandry, mortality/health in the tick) with the same shelter seam but no shared object; the agent cannot see a single "cooling capacity applied" number.
- Ventilation relief (`ventilationAirflowHours`) improves intake (`livestock-ration.ts:970-973`) but is not part of `shelterThermalRelief`, so it never reduces thermal mortality/health. Mechanical cooling is half-wired.

## Evidence

- `src/farmbench/engine/livestock-ration.ts:1065` (`mitigateThermalLoad`)
- `src/farmbench/engine/livestock-ration.ts:1173` (`shelterThermalRelief`)
- `src/farmbench/engine/livestock-tick.ts:253`
- `src/farmbench/engine/livestock-husbandry.ts:228`
