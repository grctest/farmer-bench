# Stage 1 — Orientation

**Verdict: Mostly ready.** The agent can see today’s heat pressure (tMax, THI, heat-danger flag), herd thermal state, condition trend and shelter inventory before it acts; the gaps are a missing proactive heat alert and an undiscoverable shelter action.

## What works

- `src/farmbench/engine/observe.ts#buildObservation` (`observe.ts:1179`) publishes a `weather` view containing `tMaxC`, `tMinC`, humidity, wind and a `heatDome` readout (`observe-views.ts:1001-1002`), plus `get_weather_forecast` for a 7-day outlook (`lat.md/weather#Forecasts`).
- Each `HerdObservation` carries `tankTempC`, `shelterKind`, `daysSinceBirth`, `thi`, `windChillC`, `heatDanger`, `coldDanger`, `thermalThreshold`, `nutrition.conditionScore`, `feedDaysRemaining` and `waterDaysRemaining` (`observe.ts:194-262`, built at `observe-views.ts:1330-1449`). A seed-1 opening probe confirmed these keys are actually present in the returned observation.
- `get_herd_status` duplicates the thermal indices for pull-based checks (`tools/registry/foundation.ts:376-388`), and `get_climate` reports the active regime (`lat.md/weather#Climate regimes`).
- Tool discovery: the generated schema for `manage_livestock` exposes `shelterKind`, `brooderTempC`, `heated`, etc. through `input-schema-fallbacks.json` (`all` set + per-tool entries; `lat.md/tool-domains#Schema fallbacks`).

## What is broken / missing for an agent

- There is **no heat alert** in `observe-alerts.ts`: the per-herd loop at `observe-alerts.ts:921-979` covers frozen water, newborns and dairy only; the only heat alert is crop flowering heat (`observe-alerts.ts:848`). A text-only agent that does not inspect `weather`/`herds` is never told heat is arriving.
- The `manage_livestock` description (`tools/livestock/livestock.ts`) lists inspect/feed/water/collect/…/growth_curve but omits `shelter`, so the mitigation action is not advertised even though the schema key is present.
- `conditionScore` is a coarse 1–5 weight ratio (`livestock-depth.ts#bodyConditionScore`) and there is no condition *trend* field in `HerdObservation`, so “heat pressure versus cooling capacity” must be inferred from current numbers.

## How to fix

- Add a `heat:thermal:{herdId}` alert in `observe-alerts.ts` when `heatDanger` or tMax ≥32 °C with an open shelter, with `enablingTool: 'manage_livestock'` and `action: 'shelter'` in the message.
- Add `shelter` (and `action: 'shelter', shelterKind: 'barn'|'shelter'|'windbreak'`) to the `manage_livestock` description.
- Add `conditionTrend` from `bcsTrend` (`livestock-depth.ts#bcsTrend`) to `HerdObservation`.

## Citations

`lat.md/tools#Observations`; `lat.md/livestock-systems#Nutrition and growth`; `lat.md/weather#Daily weather`; `src/farmbench/engine/observe.ts:1179`; `src/farmbench/engine/observe.ts:194-262`; `src/farmbench/engine/observe-views.ts:1001-1002,1330-1449`; `src/farmbench/engine/observe-alerts.ts:921-979`; `src/farmbench/tools/registry/foundation.ts:376-388`; `src/farmbench/tools/input-schema-fallbacks.json` (`tools.manage_livestock`).
