# Stage 1 - Tool exposure

Are the paged zone/grid/herd read tools registered, routed and callable?

## Contract

`lat.md/engine-support.md#Zones and spatial readers` says zone fan-out,
pagination, zone NAV and spatial-health readers connect realism data to reports.
The tools must therefore be reachable from the public tool surface, not just
exported from an engine module.

## What the source shows (verified)

All five read families are in the live registry:

| tool | definition | registry path |
|---|---|---|
| `get_field_status` | `src/farmbench/tools/registry/observability.ts:497` | `observabilityToolEntries`, `src/farmbench/tools/registry/observability.ts:2912` |
| `get_zone_detail` | `src/farmbench/tools/registry/observability.ts:1223` | same |
| `get_zone_alerts` | `src/farmbench/tools/registry/observability.ts:1525` | same |
| `get_nav_breakdown` | `src/farmbench/tools/registry/observability.ts:1449` | same |
| `get_grid_status` | `src/farmbench/tools/registry/grid.ts:134` | `gridToolEntries`, included at `src/farmbench/tools/registry.ts:135` |
| `get_herd_status` | placeholder `src/farmbench/tools/registry/foundation.ts:137`, handler `:1041` | `foundationToolEntries`, included at `src/farmbench/tools/registry.ts:212` |

`src/farmbench/tools/registry.ts:134-136` spreads `observeToolEntries`,
`gridToolEntries` and `observabilityToolEntries` into the registry, and `:212`
adds the foundation entries. `tests/unit/tools/registry-inventory.test.ts:220,293-294`
pins the names.

Argument surfaces are expressible: `get_herd_status` publishes a hand-written
schema with `detail`, `cursor`, `limit` (`foundation.ts:143-164`), and the
generated fallback surface for the zone tools includes `zone_id`/`zoneId`,
`cursor` and `limit` (`src/farmbench/tools/input-schema-fallbacks.ts:304-331`,
`COMMON_TOOL_ARG_KEYS` at `:1216-1251`).

Wake/sleep consumers are also routed: `criticalWakeAlerts` and
`shouldWakeEarlyForAlerts` are called from `src/farmbench/runner/phase-advance.ts:301,343`
and `src/farmbench/runner/phase-controller.ts:74`; `quietDayHint` from
`src/farmbench/runner/dispatcher.ts:1589`.

## Verdict

**Exposed and routed.** No finding in this stage. Reachability is source-verified;
it was not re-probed at runtime (see [verification.md](verification.md)).

## Caveat carried into later stages

Registration does not imply the payload is useful. `get_zone_detail` is
registered but its `cells` are fabricated (ZO-01 in
[findings-and-fixes.md](findings-and-fixes.md)), and `get_herd_status` is
registered but its published default limit is rejected by its own guard
(ZO-06).
