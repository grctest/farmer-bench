# Zone-observability-settlement farmer — readiness audit index

Scope: one narrow systems lens — **is the zonal crop lifecycle + per-zone "settle each planted zone exactly once" loop live, observable and correct under `realism_v1`?** The audit adopts a profit-seeking agent driving a fixed `--seed 1` season through the public tool surface, then drives the named zone helpers from small `bun` probes and compares per-zone crop state and notices before/after. It does **not** audit broad profitability, zone alert paging (`observability/08`), or zone commit composition (`operations/06`), and it never frames zones/VRA as available under `standard`.

## Probe setup

All results below were produced by actually running commands; no value was hand-authored. Environment: `export PATH="/workspace/.tools:$PATH"` (the default `bun` is broken), `export FARMBENCH_DATA_DIR=/tmp/opencode/probe-spatial-10/data`. No live model provider was invoked.

Concurrent external edits were observed in `src/` (`src/farmbench/engine/agronomy.ts.new` present; `scheduler/index.ts` changed `lastProgressHours: hours` → `productiveHours` mid-audit). To keep probes parseable, the tree was mirrored to `/tmp/opencode/probe-spatial-10/mirror` with `node_modules` symlinked. All probed files are byte-identical live-vs-mirror except `scheduler/index.ts`, whose only diff is the unrelated `lastProgressHours` line; the live zone-commit call sequence at `scheduler/index.ts:452/459/472` is unchanged. `src/` was never edited by this audit.

Probes actually executed:

| Probe | Command | Observed |
|---|---|---|
| Toolchain check | `bun run farmbench smoke --seed 1` | `smoke_completed`, 4 phases, stateHash `e4f7b0d0…` (node_modules repaired) |
| Orientation | `probe1-orientation.ts` — `createRun` standard/realism_v1 seed 1, `createSession`, `buildObservation`, `invokeTool` | realism `zoneCount: 1` (Z-01); `get_zone_status`/`get_zone_crop_status` → `UNKNOWN_TOOL`; `get_observation` 36 keys, none per-zone |
| Zone readers | `probe1b-zones.ts` — zone tool list + `get_field_status` + `buildObservation` | tools: `get_field_status`, `get_zone_detail`, `get_grid_status`, `get_zone_alerts`, `get_management_zones`; `get_field_status.zones` = `[{zoneId:'Z-01',acres:40,cropId:null,yieldPotentialPct:100}]`; observation `fields[0]` has no `zones` key |
| Stages 2–8 helper probe | `probe2-main.ts` — 3-zone seed-1 field; `planPlantFanout`, `planHarvestFanout`, `mixedFieldNotice`, `plantZone`, `advanceAllZones`, `harvestZone`, `applyZoneCompletion`, `buildObservation`, `invokeTool get_zone_detail`/`get_field_status`, `invokeTool plant_field` | fanouts enumerate all 3 zones with explicit skips, no duplicates; 3 zones planted once (stage `planted`, gdd 0), double plant → `ZONE_OCCUPIED`; one advance = gdd 9, two = gdd 18; 3 unique harvest lots; double harvest → `ZONE_NOT_MATURE`; `obs.fields[0].zones = null`; `get_zone_detail.stage = null`; mixed-field notice in tool data only, not in state/observation |
| Settlement/idempotency | `probe3-settlement.ts` — non-zero residue till order and mature harvest order | `applyZoneCompletion` twice without commit bit: residue 1000 → 840.90 → 707.11 (**double-applied**); `applyZoneCompletion(harvest)`: `committed:true`, `ZONE_COMPLETE` event, inventory 0→0, stand still `active`; `applyZoneDECommit(harvest)`: inventory 0→1 lot `L-F-001-Z-01-corn`, stand `fallow`, second call still 1 lot |
| End-to-end dispatcher | `probe4-e2e-plant.ts` — `createRun(realism_v1,seed 1)`, 3-zone field, `invokeTool plant_field zones:[Z-01,Z-02,Z-03]`, 80× `end_phase` | order `WO-001` active→complete, all 3 zones planted once (stand `active`, stage `emergence`); three `ZONE_COMPLETE` notices in `state.notices` **and** three `ZONE_COMPLETE` alerts in observation; `obs.fields[0].zones = null` |
| Arg-shape check | `probe4dbg2.ts` — `invokeTool plant_field` with `zones`, `zoneIds`, `scope` | `zones:[…]` accepted (fan-out to 3 zones); `scope:'all'` rejected `VALIDATION_ERROR` (closed schema); `zoneIds` not a valid alternative on this tool |

## Stage documents

1. [Orientation](01-orientation.md) — what an agent can see about zones and their crop state before acting.
2. [Plan fanout](02-plan-fanout.md) — `planPlantFanout` / `planHarvestFanout` zone enumeration, skips and duplicates.
3. [Mixed-field notice](03-mixed-field-notice.md) — `mixedFieldNotice` visibility for skipped/mixed zones.
4. [Plant](04-plant.md) — `plantZone` per-zone mutation and exactly-once enforcement.
5. [Advance](05-advance.md) — `advanceAllZones` per-tick cadence and live caller.
6. [Harvest](06-harvest.md) — `harvestZone` per-zone lot minting and double-harvest guard.
7. [Settlement](07-settlement.md) — `applyZoneCompletion` idempotency vs `applyZoneDECommit` real settlement.
8. [Evidence and settlement](08-evidence-and-settlement.md) — end-to-end per-zone evidence, notices and what stays invisible.

## Ranked findings

See [findings-and-fixes.md](findings-and-fixes.md). Top three:

1. **High** — per-zone crop state is not in `get_observation`'s field view, and `get_zone_detail` reports the **field** stand's `stage` (`src/farmbench/tools/registry/observability.ts:373`), so plant/advance/harvest cannot be verified per zone.
2. **High** — the skipped-zone `MIXED_FIELD_USE_ZONE_TOOL` notice is only a transient tool-result field; seed-1 probe shows it never enters `state.notices` or `buildObservation`, so a skipped zone is silent after the call.
3. **Medium** — `applyZoneCompletion` is documented as idempotent but does not stamp the commit bit (`void commitZone` at `zone-commit.ts:89`); seed-1 probe double-applies its field effect (residue 1000→840.9→707.1) when called without the external `commitZone`.

## Documentation grounding

Design intent read: all non-test `lat.md/*.md` files plus root `README.md` (per section 1; excluded `plans/`, `deferred/`, `lat.md/tests/**`, `lat.md/.cache/**`). Primary anchors: `lat.md/spatial-realism.md#Field zones`, `lat.md/engine-support.md#Zone commits and spatial health`, `lat.md/engine-support.md#Zones and spatial readers`, `lat.md/crops.md#Crop development`, `lat.md/scheduler.md#Coverage and zones`, `lat.md/scheduler.md#Coverage encoding and zone commits`, `lat.md/tools.md#Observations`, `lat.md/simulation.md#Tick ordering`, `lat.md/state-model.md#NAV views`, `lat.md/agent-readiness.md`.
