# Stage 1 - Tool exposure

**Verdict:** WORKS-WITH-GAPS
**Evidence:** source-verified; runtime-probed: none.

## Contract

`lat.md/tool-catalog.md#Observation and memory` and
`lat.md/tool-domains.md#Registry groups` define the tool surface: domain entry
arrays are spread into one immutable registry
(`src/farmbench/tools/registry.ts#TOOL_REGISTRY`), then
`src/farmbench/tools/registry.ts#availableToolsForState` filters by phase,
domain prerequisite and state. `lat.md/tool-plumbing.md#Grid observability
tool` documents `get_grid_status`; `lat.md/crop-operations.md#Operation
handlers` names `get_zone_detail` as the discovery tool for zone ids.

## What works

All four paged zone/grid/herd readers are registered, ordered and routable:

| Tool | Entry | Phase/gate |
|---|---|---|
| `get_zone_detail` | `src/farmbench/tools/registry/observability.ts#getZoneDetail` (order 1.6) | `phase: '*'`, no `available()` gate, in `#observabilityToolEntries` |
| `get_grid_status` | `src/farmbench/tools/registry/grid.ts#gridToolEntries` (order 1.7, `readOnly: true`) | `phase: '*'`, spread into the registry at `src/farmbench/tools/registry.ts:135` |
| `get_zone_alerts` | `src/farmbench/tools/registry/observability.ts#getZoneAlerts` (order 4.5) | `phase: '*'`, no gate |
| `get_herd_status` | `src/farmbench/tools/registry/foundation.ts#PLACEHOLDER_TOOLS` (order 130) | `phase: '*'`; not in `LIVESTOCK_ONLY_TOOLS`, so always advertised |

Live-caller chain: dispatcher `src/farmbench/runner/dispatcher.ts#invokeTool`
-> `findTool` -> handler. For the grid tool the dispatcher supplies the full
runtime context the handler needs (`gridWorld`, `rollupCache`, `seed`, `db`,
`runId`) at `src/farmbench/runner/dispatcher.ts:1546-1552`, so the live summary
and persisted snapshot branches are genuinely reachable in an agent session.
The opening farm carries zones and a 1 m `gridRef`
(`src/farmbench/engine/scenario.ts#attachRealismZonesToField` called from
`buildStartingState` at scenario.ts:729-750), so `get_zone_detail` is usable
from tick 0 with the opening zone ids.

## What is broken or missing

- **ZO-H1 (High):** `get_herd_status` detail pages reject their own default
  limit. `src/farmbench/tools/registry/foundation.ts#invokeE2` defaults
  `limit` to `src/farmbench/engine/livestock-cohorts.ts#ANIMAL_PAGE_LIMIT`
  (`50`, livestock-cohorts.ts:63), then refuses any `detail !== 'herd'` call
  with `limit > 25` as `BATCH_TOO_LARGE` (foundation.ts:1074-1099). The
  hand-written schema advertises `maximum: 25` with `default: 25`
  (foundation.ts:161-167), but `src/farmbench/runner/tool-validation.ts#validateToolArgs`
  compiles with the shared Ajv instance and injects no defaults, so an omitted
  `limit` reaches the handler as 50. `get_herd_status({detail:'individual'})`
  therefore fails on the opening farm even though it is the documented paged
  read.
- **ZO-H3 (High):** `get_zone_detail` does not read zone stand truth for
  `cropId`/`stage` (see the findings file).
  `#getZoneDetail` uses `zone.cropId ?? field.cropStand?.cropId` and
  `field.cropStand?.stage` (observability.ts:1343-1344), while zoned planting
  writes only `zone.cropStand` (`src/farmbench/engine/crop-zones.ts#plantZone`,
  crop-zones.ts:548-600).
- **ZO-H2 (High):** several fields the tool publishes are permanently
  empty because their producers do not exist (`pestLevel`, `diseaseLevel`,
  `lastScouted`, `progress`); see [02-alert-source.md](02-alert-source.md).
- **ZO-M4 (Medium):** page limits advertised by schemas disagree with the
  handler; see [04-page-bounds.md](04-page-bounds.md).
- **ZO-M5 (Medium):** `get_zone_detail` materialises every cell of the whole
  field and labels them all with the requested zone id
  (observability.ts:1322-1330); at the opening 200 m x 809 m field that is
  161,800 objects per call to deliver 25 synthetic `{cellIdx, zoneId}` rows
  that carry no cell state.
- **ZO-M9 (Medium):** `get_fields` reports `OK` even when paging is refused:
  its invoke returns a hard-coded `code: 'OK'` and only forwards
  `optionalPage(...).data` (`src/farmbench/tools/registry/observe.ts:381-415`),
  unlike the sibling paged reads (436-444, 465-469, 490-494).
- **ZO-M10 (Medium):** `src/farmbench/tools/registry/grid.ts#liveGridSummary`
  calls `gridLiveChecksum(world)` inside every field row (grid.ts:101 via the
  map at 217); `gridLiveChecksum` hashes the entire world's rasters
  (`spatial/grid-tick.ts:295-319`), so the tool is O(fields x grid bytes) and
  every row reports the same global value.
- **ZO-L4 (Low):** `get_zone_detail` hides all prescriptions while any
  precision-grid soil test is pending (observability.ts:1303-1314).
- **ZO-L3 (Low):** `get_herd_status` at `detail: 'herd'` ignores cursor/limit
  and returns every herd (`#herdStatus`, foundation.ts:304-318, 746).
- **ZO-L8 (Low):** an unknown `herd_id` yields `OK` with an empty `herds`
  array rather than `UNKNOWN_ID` (foundation.ts:316-318).
- **ZO-L9 (Low):** `get_zone_detail` resolves `zoneId` by first match across
  fields when `fieldId` is omitted (observability.ts:1269-1302). Zone ids are
  only field-scoped (the advanced-systems invariant checks uniqueness per
  field), so two fields sharing a zone plan silently return the first field.

## Fix

- Default `limit` in `#invokeE2` to `Math.min(ANIMAL_PAGE_LIMIT, 25)` for
  detail reads (or clamp before the guard) and keep the 25 cap.
- In `#getZoneDetail`, resolve `cropId`/`stage` from `zone.cropStand` first.
- Page cells arithmetically from the zone's own row strips
  (`src/farmbench/engine/spatial/grid-tick.ts#zoneStripsForField`) instead of
  allocating the field-wide index array.
- Require `fieldId` when a `zoneId` matches more than one field, or mint
  globally unique zone ids.
