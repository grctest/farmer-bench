# Stage 1 - Orientation

**Contract:** `get_field_status` plus work-window reads; the agent should see today's smoke index,
lightning probability and allowable tasks.

**Result:** allowable tasks are visible through three surfaces (observation weather view, labour
status, and the `manage_work_windows` tool), but the dedicated tool publishes neither the raw smoke
index/lightning flag nor the cached window day. No runtime probe was run.

## What the agent can see (source-verified)

- `get_observation` (`src/farmbench/tools/registry/observe.ts:315`) includes the weather view with
  `workWindow` spray/harvest/outdoor status and code (`observe-views.ts:1836-1846`) and, when the
  seam exists, `smokeIndex` and `lightningWindow` (`observe-views.ts:1829-1835`). The seam is
  enabled by default (`src/farmbench/engine/weather.ts:1307-1313`), so the values appear in normal
  runs.
- `get_field_status` (`src/farmbench/tools/registry/observability.ts:497`) supplies field
  trafficability and the reasons that drive the window (`trafficabilityReason`,
  `observability.ts:645`), plus per-field rows used by `assessWorkWindow` for harvest/outdoor.
- `manage_work_windows` (`src/farmbench/tools/registry/work-windows.ts:22-70`) supports `enable`
  and `read`; `read` returns `day: state.clock.day`, `fieldId`, the three assessments and the alert
  ids (`work-windows.ts` registry lines 44-58).
- `get_labour_status` publishes a richer window read: `tracked`, cached `day`/`yearIndex`,
  `smokeIndex`, `lightningWindow`, `restartDelayHours` and the outdoor gate
  (`src/farmbench/engine/workforce.ts#workWindowLabourStatus`, `workforce.ts:1243-1286`).
- Alerts: observation tail (`observe-views.ts:4416`) includes `workwindow:smoke` (>= 55) and
  `workwindow:lightning`, both with `enablingTool: manage_work_windows`
  (`work-windows.ts:374-408`).

## What is broken or missing

1. **P18-M2 (now Low) - the cached day is unlabeled and raw flags are missing from the tool.**
   `manage_work_windows read` reports `day: state.clock.day` (`registry/work-windows.ts:48-56`) but
   `assessWorkWindow` reads the Night-cached `today` (`work-windows.ts:189-213`), which is the
   *upcoming* day after a Night pass (`work-windows.ts:148-186`). Because the tool is phase
   `M/A/E`, the two match during callable phases; the ambiguity only shows in the observation view
   at Night, which has no day field at all. The tool also omits `smokeIndex`, `lightningWindow` and
   `restartDelayHours` that `get_labour_status` publishes.
2. **P18-M3 - the spray verdict in the public read ignores field trafficability.**
   `assessWorkWindow(state, field?.trafficable ?? true)` (`registry/work-windows.ts:48-56`,
   `observe-views.ts:1771-1774`, `:1904`) passes trafficability positionally, so it applies to
   harvest/outdoor only; `sprayTrafficable` defaults to `true` (`work-windows.ts:200`). The booking
   and dispatch paths pass `{ sprayTrafficable: trafficable }`
   (`src/farmbench/tools/registry/field-work.ts:187-206`, `scheduler/index.ts:623-633`), so the
   public read can show spray open while the transaction refuses with `TRAFFICABILITY`.
   `lat.md/weather.md:65` explicitly claims all three verdicts respect trafficability.
3. **Weather alerts do not explain the closure.** `workWindowAlerts` reads only the cached index
   (`work-windows.ts:374-408`); it does not say whether smoke is marginal, does not report a
   trafficability closure, and does not attribute smoke to a wildfire event (P18-L2/L3).

## Fix

- Publish `windowDay`, `windowYearIndex`, `smokeIndex`, `lightningWindow` and `restartDelayHours`
  in the tool data, keeping `asOfDay: state.clock.day` separate.
- Pass `{ sprayTrafficable: field?.trafficable ?? true, activeEvents: state.events,
  completedTick: state.clock.ticks }` in every public `assessWorkWindow` call.
- Add the marginal/trafficability/source alerts described in `findings-and-fixes.md` (P18-L2/L3).

## Regression scenarios

- **Positive:** on an untrafficable field, `manage_work_windows read` reports spray closed with
  `TRAFFICABILITY`, matching `spray_field`'s refusal.
- **Negative:** on a trafficable field with smoke < 35 and no lightning, the three verdicts remain
  `open`/`OK` and the existing alert ids are unchanged.
