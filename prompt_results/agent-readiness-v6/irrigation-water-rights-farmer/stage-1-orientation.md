# Stage 1 - Orientation

Rights, wells, annual use, stage windows, frost outlook, energy cost, payable wall and next enabling tool before water is committed. Evidence **source-verified**; runtime not re-probed.

Audit header: ruleset `realism_v1`, canonical standard opening, 365-day horizon, seed 1 designated, no run executed.

## Evidence matrix

| Tool | Registration | Availability | Handler behaviour | Evidence | Verdict |
| --- | --- | --- | --- | --- | --- |
| `get_water_status` | `src/farmbench/tools/registry/water.ts` (`water`, phase `*`) | always advertised | Rights (annual limit, used), wells (capacity, condition), irrigation events and next enabling actions from persisted state | `#waterToolEntries`; `src/farmbench/engine/water-rights.ts#fieldWaterBudgetView` | Functional read |
| `get_field_status` | `src/farmbench/tools/registry/observability.ts:500` (`observe`, `*`) | always advertised | Field stand, soil water, stage and history | `#observabilityToolEntries` | Functional read |
| `get_weather_forecast` | `src/farmbench/tools/registry/observe.ts:496` (`observe`, `*`) | always advertised | Seeded forecast with a published skill band for frost/work windows | `#observeToolEntries` | Functional read |
| `get_climate` | `src/farmbench/tools/registry/advanced-systems.ts` (`*`) | always advertised | Climate regime and history used for drought/heat context | `#advancedSystemsToolEntries`; `lat.md/weather.md` | Functional read |
| `get_upcoming_obligations` | `src/farmbench/tools/registry/finance.ts` (`*`) | always advertised | Payable wall: scheduled water/capital items, loans and deadlines within the horizon | `#financeToolEntries`; `lat.md/tool-catalog.md` | Functional read |

## Notes

- All five are read-only and phase `*`; an agent can see rights, well capacity and the payable wall before committing water (source-verified).
- Drought-adjusted capacity is a readout here and applied transiently at settlement by the same `wellCapacityMm` helper (source-verified).
