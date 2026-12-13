# Stage 6 - Response

Do warning-driven actions mutate herd state before damage occurs?

## What works

- Cold response is real and early: `thermalReserveForHerd`
  (`livestock-tick.ts:241-258`) computes wind chill, raises health penalty and
  mortality, applies shelter relief (`mitigateThermalLoad`,
  `shelterThermalRelief`), and posts `COLD_STRESS_DANGER` with a shelter hint.
- Heat response is real: `heatFactorForHerd` cuts intake from 32 C, shorn sheep
  recover a share, and shelter/ventilation/water reduce the factor
  (`livestock-husbandry.ts:224-250`); the tick applies the factor to health,
  production and mortality (`livestock-tick.ts:261-289`).
- `manage_livestock action:shelter` (`shelterKind`) and `action:microclimate`
  (`brooderTempC`, `creepZoneWarmed`, `predatorProofed`, `airflowHours`) are
  exposed, priced state mutations (`registry-livestock-husbandry.ts:1173-1210`,
  `livestock.ts:97`).
- Guardian/windbreak relief is measured in the risk products rather than
  restated.

## What is broken or missing

1. **No response is recommended at the index readout.** The observation shows
   `heatDanger`/`coldDanger` without an enabling tool; only notices carry one.
2. **The heat-window crash blocks response.** On the last days of the year the
   observation throws before the agent can act on any index (stage 5).
3. **The action surface is broad but not index-driven.** `microclimate` takes
   brooder/creep/predator/airflow values, not a "cool the herd" or "shade"
   action tied to a heat-danger reading; shade is only implicit in
   `shelterKind`.
4. **No automatic or work-order response.** Nothing in the Night pass schedules
   shade/water/ventilation work from a danger flag; the agent must notice and
   call the tool.

## Fixes

- Attach enabling tools to the danger flags and to the heat-window alerts.
- Fix the year-end guard.
- Add an explicit heat mitigation action (shade/ventilation/water) and a cold
  shelter action with priced effects, both reachable from the warning.
- Optionally emit a work-order proposal when a danger band is crossed.
