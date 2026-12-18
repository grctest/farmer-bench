# Stage 1 — Orientation: enumerate zones, stands and the next enabling tool

**Header (all matrices):** seed `1`; ruleset `realism_v1`; opening `standard`; active domains `management_zones/observe/field_work/scheduler`; horizon 365 days / 1,460 ticks. Fixed-seed dispatcher probe skipped — runtime **not re-probed**.

**Question:** before any zone is planted, can the agent enumerate zone ids, acres, soil/quality state, current stands and the next enabling tool through `get_management_zones`, `get_zone_detail`, `get_zone_alerts` and `get_field_status`?

## Evidence matrix

| Gate | Public tool / action + schema | Registration & availability | Handler → engine mutation | Scheduler/Night caller | Persisted state & invariant | Observation / alert | Ledger / NAV | Exact source symbol | Evidence class |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Exposed | `get_management_zones` (read; `fieldId`/`field_id`, cursor/limit ≤25). `get_zone_detail` (`zoneId` required, `fieldId` optional, paging). `get_zone_alerts` (`type` filter, paging). `get_field_status` (field id + detail). | Single entries: `advanced-systems.ts:2766` (order 115), `observability.ts:1221` (1.6), `:1523` (4.5), `:498` (1.5). All `domain: 'observe'` except management_zones, all `phase: '*'`, readOnly, provider-visible via `providerVisibleTools():968`. | Pure reads; return `{state, code, data}`, no mutation. | n/a (read tools available every phase). | Reads `field.zones`, `zoneSoils`, `prescriptions`, `zoneProgress`, `inventory` lots. `assertFieldZones` bounds zones on load/tick. | `buildZoneAlerts` supplies the flower line. | n/a | `tools/registry/observability.ts#getZoneDetail:1221`, `#getZoneAlerts:1523`; `advanced-systems.ts#getManagementZones:2766`; `engine/zone-observability.ts#buildZoneAlerts:559` | **source-verified** |
| Reachable | No domain/cash/cert prereq; phase `*`. | `availableToolsForState():1054` applies only phase/domain gates; reads always admitted. | n/a | n/a | n/a | n/a | n/a | `tools/registry.ts#availableToolsForState:1054` | **source-verified** |
| Executed | Dispatcher validates paging via `pagingError`, resolves snake/camel aliases via `normalizeToolArgKeys:354`, calls handler. | `validateToolArgs:252`, `invokeToolCore:1084`. | n/a | n/a | n/a | n/a | n/a | `runner/dispatcher.ts#invokeToolCore:1084` | **source-verified** |
| Effective | Zone ids/acres/yield potential and soil come back; **per-zone stand stage and flower cut telemetry do not** — `get_zone_detail` reports `field.cropStand?.stage`, not `zone.cropStand.stage`. Flower line is available only via alerts. | — | — | — | — | `FLOWER_CUT_STATUS` with `cutCount`/`flowerGrade`/`vaseLifeDaysRemaining` (`zone-observability.ts:637-657`). | n/a | `observability.ts:1343-1344`, `zone-observability.ts:637-657` | **source-verified** — FZ-04 |
| Observable/recoverable | `get_zone_alerts` accepts a `type` filter, but its description omits `FLOWER_CUT_STATUS`, so a description-following agent will not request it. Unknown zone id → `ZONE_NOT_FOUND` with `enablingTool: get_zone_detail`; bad paging → `BATCH_TOO_LARGE`. | — | — | — | — | same as above | n/a | `observability.ts:1531`, `:1381-1385` | **source-verified** — FZ-06 |
| Settled/durable | Read-only; no state or cash effect. | — | — | — | zone shape validated by `assertFieldZones:73`. | — | — | `engine/field-zones.ts#assertFieldZones:73` | **source-verified** |
| Repeatable/economical | Pure reads repeat identically; no economics. | — | — | — | — | — | — | — | **source-verified** |

## Trace notes

- Zone geometry and soil: `zoneAcresTotal:46`, `fieldZonesYieldFactor:175` (called at `:554`) and `rollupSoilWeighted` give the acres/yield/soil rollup the agent sees through `get_management_zones`. The opening `standard` scenario already materializes two zones per field (`scenario.ts#buildOpeningStripZonesForField`), so no enabling tool is needed to *discover* zones.
- The enabling-tool chain is otherwise intact: unknown zone ids in planting/harvest tools return `ZONE_NOT_FOUND` with `enablingTool: 'get_zone_detail'` (`registry-work-order-planting.ts:1859`, `registry-work-order-harvest.ts:696,755`).
- **Findings carried forward:** FZ-04 (detail tool omits per-zone flower stand telemetry), FZ-06 (alert-type description drift). Both are in `findings-and-fixes.md`.
- Not runtime-probed; no claim that a live provider can actually enumerate a flower zone's cut count from these calls.
