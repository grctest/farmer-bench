# Stage 2 — Zone setup: bounds, unique ids and field-level acreage

**Header (all matrices):** seed `1`; ruleset `realism_v1`; opening `standard` (two opening zones per field); active domain `management_zones`; horizon 365 days / 1,460 ticks. Runtime **not re-probed**.

**Question:** can the agent build or inherit management zones and verify `FIELD_ZONES_MIN/MAX`, `ZONE_ACRES_TOLERANCE`, unique ids and `zoneAcresTotal` against the parent field?

## Evidence matrix

| Gate | Public tool / action + schema | Registration & availability | Handler → engine mutation | Scheduler/Night caller | Persisted state & invariant | Observation / alert | Ledger / NAV | Exact source symbol | Evidence class |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Exposed | `define_management_zones` (`fieldId`; `plan[]` 1–6 entries with `id` `^Z-[0-9]{2}$`, `acres>0`, optional soil/slope/drainage/yield/crop; or `samples[]`), `additionalProperties:false`. | `tools/registry/advanced-systems.ts#defineManagementZonesTool:2658`, order 115.5, domain `management_zones`, phase `*`, single registration. `DEFINE_MANAGEMENT_ZONES = 'define_management_zones'` at `:2398`. | `parseZoneDefinitions` → `createFieldZones` (`:2743`); returns zoneCount/headland/zones. | n/a | `engine/field-zones.ts#createFieldZones:463` is the single atomic writer for `zones`, `zoneSoils`, `zoneHistories`. | `get_management_zones`, `get_zone_detail`. | no direct cash posting | `advanced-systems.ts:2658-2763`; `field-zones.ts#createFieldZones:463` | **source-verified** |
| Reachable | No cash/domain prereq; phase `*`. Rejected calls return `FIELD_REQUIRED`/`UNKNOWN_FIELD`/`VALIDATION_ERROR` with `enablingTool: define_management_zones`. Available on the opening state. | `availableToolsForState():1054`. | `zoneDefinitionRefusal:2650`. | n/a | n/a | n/a | n/a | `advanced-systems.ts:2650` | **source-verified** |
| Executed | Dispatcher boundary validation then handler; `createFieldZones` changes state synchronously; errors mapped to `VALIDATION_ERROR` by the handler's try/catch (`:2741-2750`). | `invokeToolCore:1084`. | atomic writer, so a rejected builder leaves no half-updated field. | n/a | n/a | n/a | n/a | `field-zones.ts#createFieldZones:463` | **source-verified** |
| Effective | Bounds: `FIELD_ZONES_MIN = 1`, `MAX = 6` (`:31,34`); `ZONE_ACRES_TOLERANCE = 0.01` (`:41`) and `assertFieldZones:167` rejects acres > field + tolerance; unique ids checked by the `Set` at `:91-164`; `zoneAcresTotal:46` and `headlandAcres:58` reconcile against parent acres. Yield potential clamped 0..200. | — | — | — | `assertFieldZones` shared by loader and per-tick invariants (`lat.md/spatial-realism.md:9-13`). | — | — | `field-zones.ts#assertFieldZones:73`, `#zoneAcresTotal:46` | **source-verified** |
| Observable/recoverable | Result reports `zoneCount`, `headlandAcres`, `zones`; refusals name the failing field and enabling tool. | — | — | — | — | `get_management_zones` pages 25/field via cursor/limit. | — | `advanced-systems.ts:2751-2761` | **source-verified** |
| Settled/durable | No ledger line; zones are persisted in the field seam and re-validated on load/tick (`assertRealismContracts` / `assertFieldZones`). | — | — | — | Per-field 1..6 zones; `yieldPotentialPct` 0..200; `populationFactor` 0.2..1.5; `rowSpacingM` 0.15..1.0 in advanced-systems invariants. | — | — | `invariants-advanced-systems.ts` zone checks (per `lat.md/invariants.md:47`) | **source-verified** |
| Repeatable/economical | Re-defining a field's zones overwrites the atomic seam; no guard path is charged. Repeating an identical plan is deterministic. | — | — | — | — | — | — | `field-zones.ts#createFieldZones:463` | **source-verified** |

## Trace notes

- The engine builders named in the prompt are `buildFieldZonesFromSamples:315` and `buildFieldZonesFromPlan:382`; they are reached through `parseZoneDefinitions` → `createFieldZones`, not exposed as separate tools. The public surface is `define_management_zones`.
- `fieldZonesYieldFactor:175` is consumed at `field-zones.ts:554` (zone description rollup), giving the agent an acres-weighted yield factor; a one-zone 100 % layout is exactly legacy 1.
- No finding is raised for this stage: bounds, tolerance, uniqueness and atomicity are all live and source-verified. The missing flower-zone *invariant* on zone stands is reported at stage 8 / FZ-03, since it concerns cut-ledger durability rather than zone geometry.
- Not runtime-probed.
