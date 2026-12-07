# Stage 1: Orientation

Does the agent see per-zone soil/crop state, zone acreage, field quality and NAV breakdown
before acting?

| Gate | Status |
| --- | --- |
| Exposed | Yes (`get_zones`, `get_grid_status`, NAV in observation) |
| Reachable | Yes (registered tools) |
| Executed | Source-verified; runtime not re-probed |
| Effective | Reads real state |
| Observable | Yes |
| Settled | n/a (read-only) |
| Repeatable | Yes |

## Trace

- Tool/schema: `get_zones` is backed by `describeFieldZones`
  (`src/farmbench/tools/registry/advanced-systems.ts:2229`,
  `src/farmbench/engine/field-zones.ts:530`). It returns `fieldAcres`, `headlandAcres`,
  `zoneCount`, `yieldFactor`, `scalars` and per-zone `sharePct`.
- `get_grid_status` (`src/farmbench/tools/registry/grid.ts`) exposes `cellM`, checksums,
  `fieldQDay`, `qDayByZone`, zone moisture and LOD/dirty-chunk telemetry.
- NAV is projected by the observation path (`engine/observe.ts#buildObservation`,
  `:2931`); zone growing lines come from `engine/zone-observability.ts#zoneGrowingLines` and
  the NAV breakdown is assembled by `engine/scoring.ts`.
- Registration/availability: both tools are registry tools; the grid tool needs a session
  `gridWorld`/`seed`/`rollupCache` context and returns `null` live summary otherwise
  (`tools/registry/grid.ts:48-58`).
- Handler/engine mutation: none (read-only).
- Scheduler/Night caller: n/a.
- Persisted state/invariants: reads `state.fields[].zones` and `state.gridQuality`.
- Observation/alert: zone stress and completion alerts are surfaced by
  `engine/realism/zone-observation.ts#zoneBriefingAlerts` (see `lat.md/engine-support.md:71`).
- Ledger/NAV: NAV breakdown is available through the observation and score path.
- Source symbol: `field-zones.ts:530`, `grid.ts:48`, `observe.ts:2931`.
- Evidence class: source-verified.

Field-level `gridQuality` itself is not in `buildObservation`; the agent must call
`get_grid_status` to see `qDayByZone`. That is observable but indirect (see stage 8).
