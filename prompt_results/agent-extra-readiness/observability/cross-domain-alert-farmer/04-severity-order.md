# 04 — Severity order

**Question:** are critical alerts pushed below lower-severity alerts by the
merge or a later sort?

## What the design says

No `lat.md` doc promises a numeric alert ordering, but
`lat.md/tools.md#Observations` promises alerts are part of the observation and
`lat.md/engine-support.md#Zones and spatial readers` says
`zoneBriefingAlerts` flattens zone causes into briefing lines.

## Source (source-verified)

- `src/farmbench/engine/observe-alerts.ts:6042-6051`:
  `ALERT_SEVERITY_PRIORITY = { critical: 0, high: 1, medium: 2, low: 3 }` and
  `alertPriority(alert) = ALERT_SEVERITY_PRIORITY[severity ?? ''] ?? 4`.
  Lower numbers sort first, so `critical` is strictly ahead of `high`.
- Sorting happens three times: `observe-views.ts:7666-7669` (tail), then after
  the final merge in `observe.ts:6558-6563`, and again in the prompt
  (`providers/prompt.ts:301`).
- `AlertObservation.severity` is typed
  `EventState['severity'] | 'critical'` (`observe.ts:2948`) and `EventState`
  severity is `'low' | 'medium' | 'high'` (`state/record-state.ts:136`), so
  `critical` is a first-class alert severity.
- `zoneBriefingAlerts` (`engine/realism/zone-observation.ts:59`) maps zone
  `critical` → `'critical'` (not `high`), `warn` → `medium`, `info` → `low`;
  it also preserves `nativeSeverity` on the alert (`:67`). The old downgrade
  suspected by the prompt is gone.
- The prompt layer sorts by `alertPriority` before slicing
  (`providers/prompt.ts:301`) and drops only after the top 25
  (`:734-745`), so a critical alert cannot be evicted by the cap.

## Live evidence (runtime-probed, `--seed 1`)

Fresh session day 1: 18 alerts, sorted `high → medium → low` (no critical in
the starting farm).
After 2 simulated days + `buy_livestock` + `manage_livestock action=treat`:
36 alerts, sorted `critical(1) → high(3) → medium(15) → low(17)`; the critical
row is `WITHDRAWAL_ACTIVE:H-002` at index 0.
`selectPromptAlerts` on the same 36 rows returns `unique=36, duplicates=0`,
critical rank `0`, and the top five are
`critical:WITHDRAWAL_ACTIVE:H-002`, `high:biosecurity:standstill:H-002`,
`high:reserve:feed:H-001`, `high:workwindow:smoke`, `medium:farmplan:unfiled`.

## Tests that pin it

- `tests/unit/engine/enh-slice-12.test.ts:267` pins `alertPriority` values.
- `tests/unit/engine/wave4-observation-fixes.test.ts:109-125` pins that a zone
  `critical` briefing keeps `severity: 'critical'`.

## Status

- **Pass.** Critical outranks high, and all three sorts use the same comparator;
  the earliest comparator is anchored on `critical: 0`.
- Evidence class: `runtime-probed` + `source-verified` + `test-backed`.

