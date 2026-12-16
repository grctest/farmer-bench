# Stage 1 - Orientation

## What works (source-verified)

- `manage_work_windows` (`src/farmbench/tools/registry/work-windows.ts#workWindowToolEntries`,
  order 108.0) supports `enable` and `read`; `read` returns the day, the
  consolidated `windows` (spray, harvest, outdoor with status, reasons, code,
  enabling tool) and the alert ids. It accepts an optional `fieldId` to supply
  field trafficability.
- The observation includes work-window alerts (`workWindowAlerts` feeds
  `src/farmbench/engine/observe.ts#buildObservation`), and the labour status
  publishes the cached window (`workWindowLabourStatus`).
- `get_field_status` shows the field's persisted `trafficable` flag.

## Gaps for an agent

- The smoke index and lightning flag are per-day and cached; the readout shows the verdict but not the underlying index unless an alert fires (Low).
- No multi-day window outlook exists: the agent cannot plan "spray tomorrow" from the tool, only today (Medium).

## Verdict

**Exposed and functional**.
