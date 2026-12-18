# Stage 2 — Per-zone planting and identity

**Verdict: Fully functional** (source-verified), with one Low finding (FFZ-05, dead `cut_flowers` worker-specialty op; see findings). No planting-loop blocker.

## Gates

| Gate | Result |
|---|---|
| Exposed | `plant_field` with `zoneId`/`zones[]` (`tools/registry/field-work.ts#fieldWorkToolEntries`) and `createZonedPlantingWorkOrder` (`tools/registry-work-order-planting.ts`). |
| Reachable | `parseZoneScope` resolves zone ids from state; wrong crop/missing lot refused before booking; catalog available in invocation context. |
| Executed | `applyZoneDECommit` plant case calls `plantZone`/`replantZone`; `isZoneDEOp` admits `plant`. |
| Effective | Zone receives a `CropStand` with catalog GDD, cutting plan, seed-lot id, population and valuation terms; lot seed consumed once. |
| Observable/recoverable | Specific errors `ZONE_NOT_FOUND`, `ZONE_OCCUPIED`, `VALIDATION_ERROR`, `UNKNOWN_ID`, `UNSUPPORTED_CROP`; enabling tool hints. |
| Settled/durable | Stand persisted on `field.zones[].cropStand`; work-order effect data carries seed terms. |
| Repeatable | Idempotent commit: an active stand short-circuits (`crop-zone-commit.ts:786–793`). |

## Evidence matrix

| Claim | Exact symbol | Class |
|---|---|---|
| Zone scope parsing incl. aliases | `engine/zone-fanout.ts#parseZoneScope` (82–120): `zoneId`, `zone_id`, `zones[]`, `zoneIds`, `zone_ids`, `scope:'all'` | source-verified |
| Zone plant gates | `engine/crop-zones.ts#validateZonePlant` (330–379): not found, acres mismatch, occupied, non-finite soil temp, plant-back, cold-seedbed warning | source-verified |
| Per-zone stand write | `#plantZone` (≈480–601): `createCropStand` with `cuttingPlan`, `yieldUnit`, valuation, seed lot id | source-verified |
| D/E commit owns planting | `engine/crop-zone-commit.ts#isZoneDEOp` (133) + plant case (780–969) | source-verified |
| Catalog GDD/cutting passed on live path | `crop-zone-commit.ts:803–813, 886–894, 938–950` (`clampVarietyGddTarget(..., catalogCrop.gdd.to_maturity_c_days)`, `catalogCrop.gdd.base_c`, `cuttingPlan: catalogCrop.cutting`) | source-verified |
| Wrong crop / missing lot rejection | `tools/registry-work-order-planting.ts:1159–1207` (unknown seed lot `UNKNOWN_ID`; productId must equal `seed-${cropId}` or `seed-${cropId}::...` → specific refusal) | source-verified |
| Flower cutter binding (equipment) | `engine/scheduler/machine-capability.ts:861–899` (`flowerCutterBound`, `IMPLEMENT_INCOMPATIBLE`, `configure_machine`) | source-verified |
| Dead worker-specialty op | `scheduler/work-orders.ts:94` and `scheduler/index.ts:265` vs bookings at `registry-work-order-harvest.ts:931–936` → FFZ-05 (Low) | source-verified |

## Complete trace

- **Public tool/action + schema:** `plant_field` accepts `zoneId`/`zones[]`, `cropId`, `seedLotId`, `acres`; planting work-order tool validates crop against catalog and seed lot against `seed-${cropId}`.
- **Registration/availability:** `fieldWorkToolEntries` (order 11) plus `createPlantingWorkOrder`; catalog-required, so `cut_flowers`/`sunflower_flowers` resolve only when catalog loaded.
- **Handler:** `createZonedPlantingWorkOrder` derives zone acres from persisted geometry (caller acres echoed as ignored), books seed expense once, then D/E completion applies per zone.
- **Engine mutation:** `applyZoneDECommit` plant case → `plantZone` → `createCropStand` with `flowerCutting` from `createFlowerCuttingState` and catalog `yieldUnit: 'bunch'`.
- **Scheduler/Night:** queued planting orders bind seed at dispatch (`scheduler/index.ts#runScheduler`); seed shortage leaves order queued with `order_input` recovery.
- **Persisted state/invariants:** `field.zones[].cropStand`, `seedLotId`, `plantingDay/Year`; invariants require flower stands to have a cut ledger on field stands (zone-ledger hardening gap FFZ-06).
- **Observation/alert:** `get_zone_detail`, `get_observation` per-zone stand stage/GDD.
- **Ledger/NAV:** seed expense posted once per order; zoned stand valued at planting (`zoneValuationFor` in `crop-zones.ts`).
- **Exact source symbols:** `zone-fanout.ts#parseZoneScope`, `crop-zones.ts#validateZonePlant/#plantZone`, `crop-zone-commit.ts#applyZoneDECommit/#isZoneDEOp`, `registry-work-order-planting.ts#createZonedPlantingWorkOrder`, `machine-capability.ts#machineCapabilityVerdict`.
- **Evidence class:** source-verified.
