# Stage 5 - Delivery

## What works (source-verified)

- Indices and flags appear in the observation herd projection for every herd
  (`src/farmbench/engine/observe-views.ts:4153-4176`) and in the
  `get_herd_status` thermal block for native tool callers
  (`src/farmbench/tools/registry/foundation.ts:590-614`).
- Forward heat-window alerts exist for layers
  (`src/farmbench/engine/observe-alerts.ts:1724-1747`), feedlots (1748-1777 and
  3129-3157) and broilers (3102-3128), and a frozen-water alert names
  `manage_water_ops` (1778-1786).
- The cold-stress notice reaches the observation notices with an enabling tool
  (`observe-alerts.ts:4470`), and the prompt keeps high/critical alerts plus
  deadline-bearing alerts under truncation
  (`src/farmbench/providers/prompt.ts:271-276, 701-746`).

## Gaps for an agent

- **Alert forecasts are seeded wrong.** The layer and feedlot heat windows in
  `environmentalReadinessAlerts` use the literal `'farmbench'` seed and no
  climate regime; the feedlot window is duplicated with the run-seeded path
  (Medium, M4).
- **No flag-derived thermal alert.** No alert consumes `heatDanger` or
  `coldDanger`; dairy, beef, sheep and swine have no forward heat alert, and
  cold has no pre-warning at all (Medium, M1/M2).
- **Medium alerts can be dropped.** Heat-window alerts are medium severity for
  layers and broilers, so the 25-alert cap can discard them; only high/critical
  alerts survive hard truncation (Medium, M2).
- **No schema-fallback keys for thermal data.** `input-schema-fallbacks.ts`
  exposes `shelterKind` (806-807, 1491-1492), `brooderTempC` (808),
  `creepZoneWarmed` (810) and `airflowHours` (875), but no `thi`,
  `windChillC`, `thermalThreshold` or margin key. There is no advisory tool
  that accepts index data as input, so this is a symptom of the missing
  response action (M3) rather than an independent runtime bug (Low, L3/L5).
- The `detail` herd projection carries `heatDanger` but not `coldDanger`, `thi`,
  `windChillC` or `thermalThreshold` (`observe.ts:1634-1660`,
  `observe-views.ts:4055`) (Low, L5).

## Fix

Add one flag-derived thermal alert per herd (severity from margin, enabling
tool, species threshold), fix the alert seed/climate (M4), expose `thi` /
`windChillC` / margins as typed keys, and extend the forward window to cold and
to every species.

## Verdict

**Delivered but weakly.**
