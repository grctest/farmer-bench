# Stage 1 - Orientation

## What works (source-verified)

- `manage_work_windows` (`src/farmbench/tools/registry/work-windows.ts#workWindowToolEntries`,
  order 108.0, phase M/A/E) supports `enable` and `read`. `read` returns the
  day, the optional `fieldId`, the consolidated `windows` (spray, harvest,
  outdoor: status, reasons, canonical code, enabling tool) and the alert ids
  (`registry/work-windows.ts:42-58`).
- The weather block of the observation publishes `smokeIndex` and
  `lightningWindow` when the seam exists, and always a `workWindow` status/code
  triple for spray, harvest and outdoor
  (`src/farmbench/engine/observe-views.ts#projectWeatherView:2312-2329`).
- Per-field trafficability rows and a worst case carry spray/harvest codes
  (`observe-views.ts:2385-2403`), and the field spray-stop block carries the
  spray verdict, enabling tool and tomorrow's forecast band
  (`observe-views.ts:3719-3765`).
- Work-window alerts are part of the observation alerts
  (`observe-views.ts#buildObservationTail:5067`), and the labour status
  publishes the cached window plus the outdoor gate
  (`src/farmbench/engine/workforce.ts#workWindowLabourStatus:1295-1309` via
  `src/farmbench/tools/registry/labor.ts:2123`).
- `get_field_status` publishes the persisted `trafficable` flag and its reason
  (`src/farmbench/tools/registry/observability.ts:588`, `:639`), so an agent can
  ground itself before reading the window.

## Gaps for an agent

- The `read` payload labels `state.clock.day`, not the cached window day, and
  omits the raw smoke index, lightning flag and restart delay (P18-M2, Low).
- The observation `workWindow` block carries no reasons or enabling tool, and a
  trafficability closure produces no alert at all.
- No multi-day outlook or history exists, so "spray tomorrow" cannot be planned
  from the tool surface (old L1, Low).
- `get_field_status` has no work-window verdict; the agent must know to read the
  weather block or call `manage_work_windows`.
- `manage_work_windows` is absent from `lat.md/tool-catalog.md` even though it
  is registered.

## Verdict

**Exposed and functional**. The orientation surface is broad (tool, weather
block, per-field rows, labour status), but the raw drivers and a forward view
are still missing.
