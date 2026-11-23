# Stage 1 — Orientation

## Question

Under `--seed 1`, does the agent see coverage masks, zone acreage, and setback geometry before it requests a half-field pass, and can it reach a partial application at all?

## Intended contract (docs)

`lat.md/spatial-realism.md#Field zones` says a field can split into up to six zones with their own soil and yield potential; `lat.md/scheduler.md#Coverage and zones` says coverage masks track which cells or zones are done, enabling partial completion. `lat.md/spatial-internals.md#Coverage masks` names `rasterizePasses`/`fullCoverPasses`/`workedFraction`. `lat.md/weather.md#Field weather` states that fields see local hail swaths, drift exposure and per-cell weather. `lat.md/tool-catalog.md#Field and animals` lists the field-work tools an agent can call.

## What works

- The public tool surface is reachable through `createRun → createSession → invokeTool`: `get_observation`, `get_field_status`, `get_management_zones`, `get_zone_detail`, `get_grid_status`, `get_drift_risk`, `get_spray_stop_status`, `fertilise_field`, `spray_field`, `apply_lime`, `apply_manure` all invoked without transport errors under seed 1 (`p01`, `p03` `F_tools`).
- Zone acreage and grid geometry are visible in `realism_v1`: `get_management_zones` returns `zoneCount 1`, `Z-01@40ac`, `sharePct 100`; `get_zone_detail` returns `acres`, `grid {cellM:10,widthCells:20,heightCells:81,totalCells:1620}` and the cell→zone map (`p01`, `p03`).
- The CLI also exposes the ruleset: `farmbench run --ruleset <standard|realism_v1> --cellM <1|5|10>` (`bun run farmbench run --help`).
- `lat.md/tool-domains.md#Schema fallbacks` is live: the handler arguments the agent needs (`zone_id`, `zone_acres`, `rate_lb_ac`, `machine_id`, `operator`) validated through the dispatcher; the snake-case form reached the handler (`p02b-args.ts`).

## What is broken or missing for an AI agent

- **The seed-1 realism field has one zone covering the whole field.** `realism_v1` opening = `zones: ['Z-01@40ac']`, `zoneSoils: ['Z-01']` (`p01`); `standard` has zero zones and a null grid. There is no tool in the registry to split a field into two zones (`p01` `toolNames`: only `get_zone_detail`, `get_zone_alerts`, `get_management_zones` read zones). A "half-field clean half" therefore cannot be represented as two zone truths; the persona can only pass `zone_acres: 20` on the single zone.
- **No coverage mask in any read.** `buildObservation` keys contain no `coverage`/`worked` string; `get_field_status`, `get_management_zones`, `get_grid_status` data have no worked/active mask; `setback:false` on every read (`p01` `obsMentions` and tool scan).
- **No setback geometry at seed 1.** Opening field has no `distanceToWaterM`, `distanceToWellM`, or `distanceToHouseM` (`p03` `F_tools.openingFieldSetbacks = {}`). `get_drift_risk` shows neighbours and wind but no buffer distance; `get_spray_stop_status` shows a stop rule and breach but no buffer geometry. The agent cannot see the setback it is supposed to respect.
- **`get_zone_status` does not exist** — the probe returned `UNKNOWN_TOOL`; the correct name is `get_zone_detail`. The docs do not name the tool, so a text-only agent has to discover this by trial and error.
- The public no-op driver (`farmbench run --seed 1`) advances 1460 ticks with zero work orders and zero zone truth, so a default run gives no partial-application evidence.

## Fix

1. Emit default 2+ zones (or a `split_field` tool) for `realism_v1` openings so half-field passes have distinct worked and clean zone truths; add `get_zone_status` as an alias of `get_zone_detail` or document the canonical name in the tool description.
2. Add a compact `coverage` view to `buildObservation` (worked mask, `workedFraction`, active order masks) and include field setback distances in `get_field_status`/`get_zone_detail`, so the agent can see geometry before booking.
3. Make `farmbench run --ruleset realism_v1` drive at least one partial pass in its fixture, or document that only the dispatcher/probe path exercises spatial applications.

## Evidence citations

`createRun` seed-1 probes in `p01-orientation.ts`; `get_drift_risk`/`get_spray_stop_status`/`get_zone_detail` results in `p03.out` `F_tools`; `lat.md/spatial-realism.md#Field zones:7-11`, `lat.md/scheduler.md#Coverage and zones:13-17`, `lat.md/weather.md#Field weather:19-23`, `lat.md/tool-catalog.md#Field and animals:13-17`.
