# Zone-observability-settlement farmer — readiness audit index

Scope: one narrow systems lens — **do zonal crop lifecycle and per-zone settlement settle each planted zone exactly once under realism?** Verdict: **PASS on mutation/settlement, PARTIAL on durable observability**. Fanout covers every zone, skip notices are produced, plant/advance/harvest are live, and `applyZoneCompletion` is idempotent when the commit bit is set; but the mixed-field notice is a transient tool-result field, not a persisted state notice, and `applyZoneCompletion` does not stamp the bit itself.

## Probe setup (all probes actually run)

`PATH=/workspace/.bun/bin:$PATH`, `FARMBENCH_DATA_DIR=/tmp/opencode/probe-b21`, Bun 1.4.5. `[SOURCE]` = direct read; `[PROBE]` = executed.

| Probe | Command | Observed |
|---|---|---|
| Seed smoke | `bun run farmbench smoke --seed 1` | 4 phases, day 2 / morning / tick 4, `stateHash e4f7b0d0…` |
| Realism run | `createRun({seed:'1',rulesetId:'realism_v1'})` | field `F-001`, one zone `Z-01`, 40 acres, no standing crop; `gridTickEnabled:true` |
| Fanout | `planPlantFanout`/`planHarvestFanout` over `[Z-01,'NOPE']` with one synthetic missing zone | plant `Z-01 ok`, `NOPE ZONE_NOT_FOUND`; harvest `Z-01 ZONE_NOT_MATURE`, `NOPE ZONE_NOT_FOUND`; `mixedFieldNotice` headlined the skips; `headlineSkips` moved `NOPE` first |
| Settlement | `applyZoneCompletion` on a synthetic `till` order with two 100%-complete zones | first call `committed:true`, event `ZONE_COMPLETE`; second call with commit bit `committed:false`, event `null`, state reference unchanged |
| Tests | `bun test tests/unit/engine/crop-zones.test.ts` | 12 pass, 0 fail, 53 expects |
| Grid test | `bun test tests/unit/engine/grid-tick-wiring.test.ts` | 17 pass, 0 fail, 8,246 expects |

## Stage documents

1. [Orientation](01-orientation.md) — where per-zone crop state and notices are visible.
2. [Plan fanout](02-plan-fanout.md) — `planPlantFanout`/`planHarvestFanout` coverage.
3. [Mixed-field notice](03-mixed-field-notice.md) — skip headlining and its persistence gap.
4. [Plant](04-plant.md) — `plantZone` fanout and once-only application.
5. [Advance](05-advance.md) — `advanceAllZones` per tick.
6. [Harvest](06-harvest.md) — `harvestZone` per planned zone.
7. [Settlement](07-settlement.md) — `applyZoneCompletion` idempotency and the commit-bit seam.
8. [Evidence and settlement](08-evidence-and-settlement.md) — what the probe proves/does not.

## Ranked findings

See [findings-and-fixes.md](findings-and-fixes.md). Top three:

1. **Medium** — the `MIXED_FIELD_USE_ZONE_TOOL` notice is attached to the tool **data payload** only (`registry-work-order-planting.ts:1575-1585`, `registry-work-order-harvest.ts:661-669`), not to `state.notices`; a skipped zone is not visible to later reads or briefings.
2. **Medium** — `applyZoneCompletion` reads `order.committedZones` but never stamps it (`void commitZone` at `scheduler/zone-commit.ts:89`); idempotency depends on the scheduler caller separately calling `commitZone` (`scheduler/index.ts:985`).
3. **Low** — `buildObservation`'s `FieldObservation` has no `zones` field; per-zone crop state requires `get_field_status(include_zones:true)`/`get_zone_detail` (`tools/registry/observability.ts:435-490,1074`).

## Documentation grounding

Read all non-test `lat.md/*.md` docs plus root `README.md`. Anchors: `lat.md/spatial-realism.md#Field zones:7-13`, `lat.md/engine-support.md#Zone commits and spatial health:75-81`, `lat.md/crops.md#Crop development:17-21`, `lat.md/simulation.md#Phase clock:9-15`.
