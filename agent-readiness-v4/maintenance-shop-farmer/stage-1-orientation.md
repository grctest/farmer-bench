# Stage 1 — Orientation (v4)

## Intended behavior

`prompts/45` §3.1 requires `get_machinery_status` to expose condition, service due, parts on hand and open jobs, with shop alerts visible in observation.

## Current state

**Works.** `get_machinery_status` (`src/farmbench/tools/registry/machinery.ts:235-285`) now publishes `condition`, `hoursUntilService`, `grounded`, `outOfService`, `readyTick`, `partsStatus`, `repairTimeDays`, `coldStartRiskPct`, `fullConditionValueCents`, `laidUp` and winter-fuel fields. `manage_shop due`/`status` are registered (`src/farmbench/tools/registry/shop.ts:22-105`); probe `status` returned parts, jobs and `bayHours:16`. `shopAlerts` feeds observation (`src/farmbench/engine/shop.ts:365-410`).

**Broken/missing.** MSH-05 residual: `maintenanceDue` returns only a boolean `overdue` (`shop.ts:189-217`), not hours remaining; shop alerts have no `enablingTool`, and `noticeEnablingTool` (`src/farmbench/engine/observe-alerts.ts:1034-1048`) has no shop case; `manage_shop status` returns raw part lines with stale `arrivesDay`. Source-verified, runtime not re-probed for alert surfacing.

## Fix

Add `hoursUntilService`/`dueInHours` to `maintenanceDue`, map shop alerts to enabling tools, and project `arrivesDay:null` for delivered lines.

## Verdict

Orientation is much richer than v3; the residual is alert/due-date discoverability, not missing state.
