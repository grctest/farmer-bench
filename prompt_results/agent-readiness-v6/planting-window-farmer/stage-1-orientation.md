# Stage 1 - Orientation

GDD, soil temperature, predicted flowering, local frost/rain, optimum windows and replant feasibility before the deadline. Evidence **source-verified**; runtime not re-probed.

Audit header: ruleset `realism_v1`, canonical standard opening, 365-day horizon, seed 1 designated, no run executed.

## Evidence matrix

| Tool | Registration | Availability | Handler behaviour | Evidence | Verdict |
| --- | --- | --- | --- | --- | --- |
| `get_field_status` | `src/farmbench/tools/registry/observability.ts:500` (`observe`, `*`) | always advertised | Stand, stage, GDD, soil and history projection | `#observabilityToolEntries` | Functional read |
| `get_field_microclimate` | `observability.ts` (`observe`, `*`) | always advertised | Field-local frost/rain/soil-temperature microclimate from seeded weather | `#observabilityToolEntries`; `lat.md/weather.md` | Functional read |
| `get_weather_forecast` | `src/farmbench/tools/registry/observe.ts:496` (`observe`, `*`) | always advertised | Seeded forecast with published skill band | `#observeToolEntries` | Functional read |
| `get_crop_guide` | `observability.ts#getCropGuide` (7.5, `*`) | always advertised | Catalog GDD targets/stages, alias map and per-crop prose | `#getCropGuide` | Functional read |
| `get_replant_advice` | `observability.ts:2741` (order 1.95, `observe`, `*`, read-only) | always advertised | Crusting loss, population vs trigger, hail recommendation and season feasibility; planting day and rain come from the persisted stand; caller `plantingDay`/`rainMmLast48h` are echoed as ignored | `#getReplantAdvice`; `src/farmbench/engine/timing-curves.ts#replantTriggered`, `#crustingEmergenceLossFraction` | Functional read; F28-A |

## Notes

- All five are read-only and phase `*`, so timing can be assessed before any `M/A/E` action (source-verified).
- Replant advice is grounded in persisted stand values (`plantingDay`, `crustRain48hMm`, `emergedPlantsPerAcre`), not caller claims (source-verified; prior V28-02 fixed).
