# Stage 1 — Orientation

Question: does the agent see the spray ticket, weather stop rules and drift terms?

## What works

- **source-verified** `get_crop_protection_label` (`w3ReadToolEntries`) publishes the label
  table, the stage ladder, buffer/rainfast/REI values and the allowed override modes from
  `src/farmbench/engine/application-constraints.ts` (`lat.md/tool-catalog.md:122`).
- **source-verified** `get_field_status` publishes the day's weather (regime-aware through
  `weatherForStateRead`) plus a `sprayStop` block with the work-window status and the drift
  hold/proceed decision (`src/farmbench/engine/observe-views.ts:3719-3763`).
- **source-verified** `get_work_orders` returns the raw work-order records, so an active
  spray order's `effectData.stopRule` and `strictTicketPolicy` are visible
  (`src/farmbench/tools/registry/observe.ts:447-471`).
- **source-verified** the new `get_spray_stop_status` is registered read-only at phase `*`
  and previews a stop-rule breach for a field, an optional day and an optional rule
  (`src/farmbench/tools/registry/observability.ts:2815-2898`, `:2903-2922`).
- **source-verified** `applySprayLabelChecks` evaluates a ticket at booking and returns
  blocking reasons and priced warnings (`src/farmbench/tools/work-order-label-checks.ts:64-240`,
  `264-287`).

## Gaps

- **source-verified** the booking response still does not quote the stop-rule cutoffs against
  the day's weather or the computed breach. `createSprayWorkOrder` returns warnings and a
  standing multiplier, but no stop preview (`src/farmbench/tools/registry-work-orders.ts:2317-2346`).
  The preview exists only as a separate tool.
- **source-verified** that separate tool's provider schema omits `stopRule` and
  `completionDay`: `fallbackArgKeysFor('get_spray_stop_status')` has no per-tool entry and
  neither key is in `COMMON_TOOL_ARG_KEYS`
  (`src/farmbench/tools/input-schema-fallbacks.ts:1199-1288`, `1401-1420`). The description
  advertises arguments a native caller cannot send (N2).
- **source-verified** the observation's `labelCheck` is evaluated on synthetic conditions
  (`windMph: 0`, `hoursSinceRain: 24`, `temperatureF: 70`, `rateLbPerAcre: 0`), so
  `allowed: true` is not evidence that the field is sprayable now
  (`src/farmbench/engine/observe.ts:386-408`).
- **source-verified** the drift-term multiplier is not quoted for a planned ticket before the
  pass; it is only applied at settlement (`src/farmbench/engine/crop-operations.ts:1224-1227`).

## Fix

- Add `get_spray_stop_status: ['completionDay', 'completion_day', 'stopRule', 'stop_rule']`
  to `TOOL_ARG_KEYS_BY_NAME` and to `READ_ARG_ALLOWLIST`
  (`src/farmbench/tools/registry.ts:304-328`), since read-tool schemas drop non-id arguments.
- Attach `stopRule` cutoffs, the day's `weatherForSprayStop` values and the computed breach
  reasons to the `spray_field` booking result.
- Compute the observed `labelCheck` from real field weather and the planned product/rate, or
  remove the synthetic readout.

## Evidence labels

**source-verified** = read in this checkout; **runtime-probed** = none (static audit).
