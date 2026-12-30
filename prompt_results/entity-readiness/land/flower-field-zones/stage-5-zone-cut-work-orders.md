# Stage 5 — Zone-scoped cut work orders

**Verdict for this stage: Partially functional (source-verified).**
Per-zone harvest work orders fan out and share the repeat-cut readiness gate, and
a flower cutter machine is enforced. The crew specialty does not bind a
`flower_cutter` (`harvest` maps to `machine_operator`, FFZ-07), and a zone that
becomes unready at commit is silently completed with no notice (FFZ-06).

## What is verified

| Check | Result | Evidence |
|---|---|---|
| Harvest work order fan-out per zone | pass | `src/farmbench/engine/zone-fanout.ts#planHarvestFanout` (line 292); `createZonedHarvestWorkOrder` (`src/farmbench/tools/registry-work-order-harvest.ts`, line 560) |
| Zone scope admitted in the schema | pass | `plant_field`/`harvest_field` accept `zoneId`/`zones`/`zoneIds` (`src/farmbench/tools/registry/field-work.ts`); `parseZoneScope` (zone-fanout.ts line 104) |
| Not-at-bloom or outside window refused | pass | `isZoneHarvestReady` → `flowerStandHarvestReady` → `flowerHarvestReady`; zoned scope returns the blocked code, whole-field scope records skip lines |
| Operation vocabulary | pass (generic) | `src/farmbench/engine/scheduler/work-orders.ts#WORK_ORDER_OPERATIONS` (line 71) includes `harvest`; there is no separate flower-cut operation |
| Flower cutter machine binding | pass | `src/farmbench/engine/scheduler/machine-capability.ts` (line 942): an ornamental harvest requires a machine whose `crop_scope` includes the crop; grain combine headers refused with `IMPLEMENT_INCOMPATIBLE` |
| Crew binding | **partial** | `src/farmbench/engine/scheduler/index.ts#SPECIALTY_FOR_OPERATION` (line 249) maps `harvest: 'machine_operator'`; `flower_cutter` worker specialty exists (`src/farmbench/engine/workforce.ts` line 47) but is not required (FFZ-07) |
| Cooler gate with actionable queue | pass | `crop-zone-commit.ts` line 1420–1455: `flowerCoolingGate` failure sets the work order to `queued` with `pausedReason: COOLING_REQUIRED_CODE`, machine/operator cleared, and a notice with `enablingTool` from the gate |
| A queued cut is not silently completed | **gap** | If a zone is not ready/failed at commit, the harvest branch returns `state` unchanged (crop-zone-commit.ts ~line 1355, 1361) but the scheduler still marks the zone committed and the order can complete with no lot and no notice (FFZ-06) |

## Evidence matrix

| Gate | Exposed | Reachable | Executed | Effective | Observable | Settled | Repeatable |
|---|---|---|---|---|---|---|---|
| Create zoned cut order | `harvest_field` | yes | `createOperationWorkOrder` | order with `zones` + `effectData.kind = harvest_crop` | `get_work_orders` | n/a | yes |
| Bind cutter + crew | yes | yes | `maybeActivateCropWorkOrder` | flower-crop machine scope enforced; crew = machine_operator | order status | n/a | yes |
| Cooling prerequisite | yes | yes | commit-time gate | order queued + notice | notice with enabling tool | n/a | yes |

## Trace

- Tool `harvest_field` → `createZonedHarvestWorkOrder` → `planHarvestFanout` (per-zone lines) → `createOperationWorkOrder` → `maybeActivateCropWorkOrder`.
- Scheduler advance → `newlyCompletedZones` → `applyZoneCompletion` + `applyZoneDECommit` (`src/farmbench/engine/scheduler/index.ts` line 1182).
- Commit-time flower gates: `harvestZone` readiness/PHI, `harvestQualityOverlay`, `flowerCutting` gate, `flowerCoolingGate`.
- Ledger: `settleZoneFlowerCutLabour` (`crop-zone-commit.ts` line 933) posts per `(field, zone, cut)` via `postFlowerCutLabour`.
- Evidence class: source-verified.
