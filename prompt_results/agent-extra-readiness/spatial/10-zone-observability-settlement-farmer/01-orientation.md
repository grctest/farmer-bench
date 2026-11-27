# 1 — Orientation (seed 1)

Under a realism run the agent can read per-zone crop state via dedicated tools, but it is absent from the base morning observation and zones are not available under `standard`.

- `[PROBE]` `realism_v1` seed-1 `createRun` produced field `F-001` with one zone `Z-01`, 40 acres, `cropStand:null`; `gridTickEnabled:true`. A `standard` seed-1 run has `zones:null`, `gridRef:null` (prompt-07 probe).
- `[SOURCE]` `src/farmbench/tools/registry/observability.ts#get_field_status:435-490` accepts `include_zones` (default true) and emits `zones` rows with per-zone soil/stand/prescription summary; `#get_zone_detail:1074` and `#get_zone_alerts:1326` provide finer reads. These are dispatcher tools, so an agent can see zone crop state before acting.
- `[SOURCE]` `src/farmbench/engine/observe.ts#FieldObservation:702+` has no `zones` field — the morning briefing shows whole-field `crop` only. `zoneBriefingAlerts` lives in `src/farmbench/engine/realism/zone-observation.ts` and is consumed by tools, not `buildObservation`.
- `[SOURCE]` `lat.md/spatial-realism.md#Field zones:9` names `plantZone`/`advanceAllZones`/`harvestZone` as the zone crop lifecycle; `lat.md/engine-support.md#Zones and spatial readers:71-73` documents whole-field fan-out and skips being head-lined in a notice.

**Works:** `get_field_status` / `get_zone_detail` expose per-zone state. **Broken for an agent:** base observation omits zones, so the agent must know to call a specific tool. **Fix:** add a compact `zones` slice to `FieldObservation` for realism runs (canonically omitted under standard to keep hashes stable).
