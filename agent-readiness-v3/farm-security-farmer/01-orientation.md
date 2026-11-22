# Stage 1 — Orientation

## Intended behavior

The agent must be able to see its security posture before acting: installed controls, coverage, power needs, alarm state, patrol recency and the current deterrence factor. `lat.md/land-water.md#Farm security` publishes the tool set, and `lat.md/tool-catalog.md#Tool catalog#Crop and animal expansion` assigns those tools to the operations group. `lat.md/tools.md#Agent tools#Observations` promises compact agent views of farm truth, and `lat.md/tool-domains.md#Tool domains#Schema fallbacks` promises that native tool callers can express handler arguments.

## What works now

- `get_security_status` is registered as read-only with phase `*` and returns `controls`, `alarms`, `openAlarms` and `theftDeterrenceFactor` (`src/farmbench/tools/registry/farm-security.ts#farmSecurityToolEntries:104-125`). Seed-1 probe: initial call returned `{controls: [], alarms: [], openAlarms: 0, theftDeterrenceFactor: 1}`.
- After installing controls, a second `get_security_status` returned all four installed control records with ids, sites, install day and `conditionPct`, plus the recomputed factor.
- Open alarms surface in the main observation via `securityAlerts(state)` in `src/farmbench/engine/observe.ts#buildObservation:918` and are sorted with the other high-severity alerts (`:926-944`). The persona can therefore see that an alarm needs investigation without a separate tool call.
- Tool arguments are expressible: `install_security_control` and `investigate_security_alarm` have per-tool fallback keys for `siteId`/`controlId` and `alarmId` respectively (`src/farmbench/tools/input-schema-fallbacks.ts#fallbackArgKeysFor`, JSON table entries), so the public tool surface is not gated behind an `action`-only schema.

## What is broken or missing now

- `get_security_status` does **not** report control coverage, power requirement, persistence days, cost, whether power currently reaches a control, or patrol days remaining (`src/farmbench/tools/registry/farm-security.ts:117-122`). Those values exist only in `SECURITY_CONTROLS` (`src/farmbench/engine/farm-security.ts#SECURITY_CONTROLS:17-46`) and in prose docs. A tool-only agent cannot tell that lighting/alarm need power, that locks/GPS do not, or that a control lasts 365 days.
- There is no `get_security_catalog`/`get_security_options` tool in the 401-tool registry; `listTools()` exposes only the five security tools plus `buy_automation`, `service_automation`, `get_automation_status` and `report_grid_outage`. Cost/coverage discovery is impossible through the tool surface.
- The observation builder includes only `securityAlerts`; it has no `security` view for factor, patrol recency or powered coverage (`src/farmbench/engine/observe.ts#buildObservation:908-945`). A provider that reads only the observation will not know deterrence has changed until an alarm is open.
- `theftDeterrenceFactor` is gated by `powerAvailable(state)` (`src/farmbench/engine/farm-security.ts#theftDeterrenceFactor:343`) and by `installedSecurityCameras` (`src/farmbench/engine/automation-assets.ts#installedSecurityCameras:306-314`), but neither status tool nor observation exposes that power dependency. A grid outage silently halves the value of powered controls (verified: factor `0.25` -> `1` after `report_grid_outage`).

Fixes are in [findings-and-fixes.md](findings-and-fixes.md), FS-05.
