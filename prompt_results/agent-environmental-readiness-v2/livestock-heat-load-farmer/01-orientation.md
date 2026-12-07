# Stage 1 — Orientation

Does the agent see heat pressure versus cooling capacity: daily tMax, thermal bands, herd status, ration scores and shelter inventory?

## What works

- The observation view resolves the day once with `weatherForStateRead` (`src/farmbench/engine/observe-views.ts:2870`), which is the regime-aware resolver documented in `lat.md/weather.md`. The projected weather view carries `tMinC`, `tMaxC`, humidity, wind and wet-day fields (`observe-views.ts:1719-1741`), so the heat signal the agent sees is the same regime-adjusted series the simulation uses.
- Herd status publishes thermal readouts: wind chill and `coldDanger` from `coldStressIndex`/`stressIsDangerous` (`observe-views.ts:2558-2569`), and the newborn/cold-wet block (`observe-views.ts:2598-2631`).
- Heat alerts are emitted with enabling tools: `observe-alerts.ts:2722` warns on a forecast at or above `HEAT_STRESS_TEMP_C` and points at `manage_livestock action:microclimate` and `manage_water_ops`.
- Shelter is a persisted herd seam (`shelterKind: 'open' | 'windbreak' | 'shelter' | 'barn'`, `state/herd-state.ts:325`) that the mitigation math reads.

## What is missing or weak

- The orientation surface does not publish `heatIntakeFactor` or the resulting intake multiplier as a number; the agent sees notices and derived health/yield effects, not the band math. It must infer the intake loss from the alert text (`livestock-husbandry.ts:245-249`).
- `get_herd_status` reads regime-aware weather at the top-level view, but individual alert builders still receive a `todayWeather` slice (`observe-alerts.ts:1057`) and some compute bands directly from `tMaxC`; there is no single published "heat pressure vs cooling capacity" summary object.
- Shelter inventory is only a per-herd `shelterKind`; no tool enumerates cooling assets (shade, fans, ventilation hours) as inventory, although `ventilationAirflowHours` exists on the herd (`herd-state.ts:148-149`).

## Evidence

- `src/farmbench/engine/observe-views.ts:2870` (`weatherForStateRead`)
- `src/farmbench/engine/observe-views.ts:2558` (wind chill)
- `src/farmbench/engine/livestock-husbandry.ts:245` (heat notice)
- `src/farmbench/engine/observe-alerts.ts:2722` (heat alert)
- `src/farmbench/engine/state/herd-state.ts:325` (`shelterKind`)
