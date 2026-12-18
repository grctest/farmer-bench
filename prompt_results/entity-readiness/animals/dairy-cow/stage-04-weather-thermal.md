# Stage 4 - Weather and thermal: good and bad

**Verdict: partial.** No runtime probe.

## Evidence matrix

| Requirement | Expected | Actual source | Class | Verdict |
|---|---|---|---|---|
| Heat stress cuts intake | `heatIntakeFactor` | `src/farmbench/engine/livestock-ration.ts#heatIntakeFactor`: onset 32 °C, floor at 38 °C, humidity uplift bands, airflow relief, density penalty, water-unavailable penalty | source-verified | met as a helper |
| Live path threads persisted temperature | yes | `livestock-tick.ts` calls `heatIntakeFactor(runWx.tMaxC)` only for the layer baseline; dairy heat enters `thermalFactor` -> `effectiveYieldMultiplier` and `effectiveDiscipline.mortalityRate` | source-verified | temperature yes |
| Live path threads cooling/water/density | yes | The live call passes **only** `tMaxC`; `relativeHumidityPct`, `airflowHours`, `densityRatio`, `waterAvailable` are not supplied anywhere in the tick. `livestock-ration.ts` lines 1029-1042 (lever comparison) are an advisory helper, not the tick. | source-verified | **missed** (D-F6) |
| Intake change flows into milk | yes | `effectiveYieldMultiplier` (thermal factor folded back) -> `#productUnitsPerHead` | source-verified | met |
| Intake change flows into welfare | yes | `herdWelfare` health component reads `healthPct`, which the thermal path debits; thermal loss is also recorded as `realizedLossCents` | source-verified | met indirectly |
| Cooling/shade intervention mutates state | yes | `manage_dairy action=service_cooler` writes `HerdState.cooler.capacityCPerTick`; `cool_tank` lowers tank now; `manage_livestock action=shelter/microclimate` records shelter and airflow; winter cold uplift for ruminants (`RUMINANT_COLD_UPLIFT`) raises feed need | source-verified | met |
| Heat warning published with next tool | yes | `livestock-depth.ts#HEAT_DANGER_THI 80`, `COLD_DANGER_WINDCHILL_C -12`; observation alerts in `observe-alerts.ts` (dairy tank >3 °C alert, heat/cold alerts) | source-verified | met |
| Cold/wet wind raises maintenance | yes | `livestock-tick.ts` ruminant cold uplift on feed need when `tMinC < 0`; `BEDDING_DRY_DAYS 7` wet-bedding penalty | source-verified | met |

## Trace

- Tool: `manage_dairy` (`service_cooler`, `cool_tank`), `manage_livestock` (`shelter`, `microclimate`), `get_observation`.
- Handler: `src/farmbench/tools/registry/animal-care.ts` (dairy), `registry-livestock.ts` (shelter).
- Engine: `livestock-ration.ts#heatIntakeFactor`, `livestock-tick.ts` thermal reserve path (`thermalReserveForHerd`), `livestock-depth.ts` heat/cold bands, `dairy-operations.ts#nextTankTempC` (ambient conduction).
- Night: `advanceHerdForTick` applies thermal health/mortality and tank warming.
- Persisted: `HerdState.tankTempC`, `cooler`, `shelterKind`, `microclimate`, `healthPct`.
- Observation: heat/cold alerts, tank warning.
- Ledger/NAV: cooler service cost (cash), thermal realized loss (value), no separate weather ledger.
- Invariants: health 0..100, tankTempC bounded.

## Notes / limits

- The helper supports the levers the prompt asks for, but the live dairy path only supplies temperature; cooling and water change other state (capacity, reserves), not the intake factor. That is a wiring gap rather than a missing mechanic (D-F6).
