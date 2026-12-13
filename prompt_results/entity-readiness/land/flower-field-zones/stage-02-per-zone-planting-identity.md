# Stage 2 - Per-zone planting and identity

**Stage question:** Do zone scope parsing and the zone plant path plant each zone with the right seed lot and crop identity, reject a mismatched seed, and persist the planting per zone?

## Gate verdicts

| Gate | Verdict | Evidence class |
|------|---------|----------------|
| Exposed | Pass | source-verified |
| Reachable | Pass | source-verified |
| Executed | Pass | source-verified |
| Effective | Pass | source-verified |
| Observable & recoverable | Pass | source-verified |
| Settled & durable | Pass | source-verified |
| Repeatable & economical | Not verifiable | - |

## Evidence matrix

| Claim | Exact file/symbol | Evidence class | Verdict |
|-------|-------------------|----------------|---------|
| Zone scope parses `zoneId`, `zones[]` or acres and rejects unknown/over-capacity zones | `src/farmbench/engine/zone-fanout.ts#parseZoneScope` (89-197) | source-verified | confirmed |
| Plant fan-out builds per-zone orders | `#planPlantFanout` (199-275) | source-verified | confirmed |
| Zone planting validates zone existence, occupied stand, acres equality and plant-back | `src/farmbench/engine/crop-zones.ts#validateZonePlant` (340-459) | source-verified | confirmed |
| Plant writes the per-zone stand with cut plan and bunch unit | `#plantZone` (484-592) | source-verified | confirmed |
| DE commit persists planting per zone, idempotent on an active stand | `src/farmbench/engine/crop-zone-commit.ts#applyZoneDECommit` (747-...; plant branch 770-940), `#isZoneDEOp` (129-135) | source-verified | confirmed |
| A seed lot whose product id is not the requested crop seed is refused | `src/farmbench/tools/registry-work-order-planting.ts` (1102-1150) | source-verified | confirmed |
| Unknown seed lot id is refused | same (1103-1107) | source-verified | confirmed |
| Flower catalog supplies cutting plan and `bunch/ac` yield unit | `src/farmbench/catalog/data/crops/` flower rows; `src/farmbench/engine/flower-contract.ts#FLOWER_YIELD_UNIT` | committed-artifact | confirmed |

## Trace

`plant_field{fieldId, cropId:'cut_flowers', zones:[...], seedLotId}` → `parseZoneScope` → `planPlantFanout` → per-zone work order → activation → `applyZoneDECommit` → `plantZone` with `cuttingPlan`/`yieldUnit` → ZoneState stand. A `sunflower_flowers` seed lot for a `cut_flowers` order fails the product-id identity check before booking.

## Gaps

- None source-verified. `validateZonePlant` itself does not check the seed lot; identity is enforced one layer up in the work-order creation, which is the live path.
