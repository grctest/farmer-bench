# Stage 6 - Alerts

Design basis: `lat.md/land-water.md#Water operations`, `lat.md/nutrient-herd-detail.md#Reserves and mortality`, `lat.md/environmental-systems.md#Environmental readiness integration`.

## What works (source-verified)

- `src/farmbench/engine/water-operations.ts#waterOpsAlerts` (lines 1092-1132) publishes due unresolved frost arms (high) and one alert per herd from its latest trough check (medium), deduped per herd so a later check for another herd cannot evict an unresolved frozen trough from the 24-record history.
- The observation fan-in includes them (`observe-views.ts` line ~5069) and post-remediation merges alerts by id (`mergeAlertsById`, line ~5107, added in the working tree), so duplicate ids collapse.
- The herd freeze alert `water:freeze:<id>` (`observe-alerts.ts` lines ~1778-1786) is high severity and names `manage_water_ops` as the enabling tool.
- The Night tick posts a `STOCK_WATER_FROZEN` / `WATER_SYSTEM_FAILED` / `STOCK_WATER_PUMP_FAILED` notice with the supply and need in litres (`livestock-tick.ts#herdHasTickReserves`, lines ~393-441).
- Frost arms are bounded (24 retained records, 4 per night) and pruned by ordinal (`water-operations.ts#retainedFrostArms`).

## Gaps for an agent

- **Nothing warns before the freeze night.** Every freeze alert is derived from the persisted `waterQuality.frozenFraction` (stamped in the same Night tick that applies the loss) or from a recorded trough check; there is no alert that projects tomorrow's tMin against an unheated trough and names the heater. The feedlot/layer heat-window alerts have exactly this forward shape for heat (`observe-alerts.ts` lines ~1724-1776) but no cold equivalent (finding SW-2).
- `reserveAlerts`'s frozen-water branch is dead in production: it is called with no options (`observe-alerts.ts` line ~3009), so `tMinC` defaults to `DEFAULT_ALERT_T_MIN_C` = 10 and `waterFreezeFraction` is always 0 (`livestock-reserves.ts` lines ~746-800, ~840-848) (finding SW-5).
- `waterOpsAlerts` entries carry no `enablingTool` or `data`; the fan-in can only infer one from the message text, and the messages ("Stock water freezing on H1", "Frost protection due on field") contain no tool name. `manage_water_ops action=status` reduces them to ids (`registry/water-operations.ts` line ~403) (finding SW-14).
- The husbandry "freeze watch" string (`livestock-husbandry.ts` lines ~494-507) is advisory-only, has no enabling tool, sees only the herd's own `heated` flag (it calls `effectiveWaterHeated({ herd })` without housing or water-ops), and is truncated with the rest of the notices to the first three (`notices.slice(0, 3)`, line ~607) (finding SW-20).
- Frost-arm alerts surface only while the arm is due and unresolved, i.e. a narrow window between the start of the target day and the Night pass that resolves it.

## Verdict

**Functional after the fact, not proactive**: the alert layer reports a freeze that has already been recorded but never one that is coming.
