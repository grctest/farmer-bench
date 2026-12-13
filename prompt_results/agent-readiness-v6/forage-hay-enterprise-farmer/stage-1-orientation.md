# Stage 1 - Orientation

Grounding before hay work: eligible crops, windrows/lots, cure advice, weather and levers. Evidence **source-verified**; runtime not re-probed.

Audit header: ruleset `realism_v1`, canonical standard opening, 365-day horizon, fixed seed 1 designated, no run executed.

## Evidence matrix

| Tool / action | Registration | Availability | Handler behaviour | Evidence | Verdict |
| --- | --- | --- | --- | --- | --- |
| `manage_forage action=status` | `src/farmbench/tools/registry-work-order-forage.ts#forageToolEntries` (order 25, `field_work`, phase `M/A/E`) | always advertised | Reads the forage seam: windrows, stored lots, cover days and budget from persisted state | `forageToolEntries`; `src/farmbench/engine/forage.ts#forageCoverDays` | Functional read |
| `get_field_status` | `src/farmbench/tools/registry/observability.ts:500` (`observe`, `*`) | always advertised | Per-field stand, soil and history projection | `#observabilityToolEntries` | Functional read |
| `get_weather_forecast` | `src/farmbench/tools/registry/observe.ts:496` (`observe`, `*`) | always advertised | Seeded forecast with a published skill band, used for curing/work-window decisions | `#observeToolEntries`; `lat.md/weather.md` | Functional read |
| `get_profit_levers` | `src/farmbench/tools/registry/profit-levers.ts:21` | always advertised | Read-only lever list with prerequisite tools | `#profitLeversToolEntries` | Functional read |

## Notes

- `manage_forage` is the single forage entry; there is no shadow `mow`/`bale` tool (source-verified: one entry in `forageToolEntries`).
- Orientation is read-only; none of these tools mutates state (source-verified handlers).
- The eligible crop set is small: `FORAGE_CROPS` contains `alfalfa` and `cover_mix` only (`forage.ts:80-103`), so orientation should not assume a broad hay-crop list.
