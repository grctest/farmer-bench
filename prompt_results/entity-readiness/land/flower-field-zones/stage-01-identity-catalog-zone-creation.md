# Stage 1 - Identity, catalog and zone creation

**Stage question:** Can 1-6 zones be created on a field within the published bounds, and does the crop catalog admit `cut_flowers` and `sunflower_flowers` so a zone can hold them?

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
| `CROP_IDS` admits `cut_flowers` and `sunflower_flowers` | `src/farmbench/catalog/schemas.ts#CROP_IDS` (43-61), `#FLOWER_CROP_IDS` (68) | source-verified | confirmed |
| Flower identity is the closed two-id set; oilseed `sunflower` is rejected | `src/farmbench/engine/flower-contract.ts#isFlowerCropId`, `#FLOWER_CROP_IDS` | source-verified | confirmed |
| Zone bounds and validation | `src/farmbench/engine/field-zones.ts#FIELD_ZONES_MIN/MAX` (31-34), `#ZONE_YIELD_POTENTIAL_MIN/MAX` (36-38), `#ZONE_ACRES_TOLERANCE` (40), `#assertFieldZones` (72-171) | source-verified | confirmed |
| Atomic zone commit from samples or plan | `#createFieldZones` (465-527), `#buildFieldZonesFromSamples` (314), `#buildFieldZonesFromPlan` (381) | source-verified | confirmed |
| Zone record can hold a stand and cut plan | `src/farmbench/engine/state/realism-contracts.ts#ZoneState`; `src/farmbench/engine/crop-zones.ts#ZoneWithCrop` (`cropStand`, `flowerCutting`) | source-verified | confirmed |
| Field/parcel state carries acres, soil class and zones once | `src/farmbench/engine/state/field-state.ts#FieldState`, `src/farmbench/engine/state/land-state.ts#LandParcelState` | source-verified | confirmed |
| Commit tool is registered in the management-zones domain | `src/farmbench/tools/registry/advanced-systems.ts#defineManagementZonesTool` (2474-2579) | source-verified | confirmed |

## Trace

`define_management_zones` → builders → `assertFieldZones` → `createFieldZones` → zones/zoneSoils/zoneHistories. Flower ids flow from `CROP_IDS` through the crop catalog and are accepted as `cropId` in zone plans (validated against the catalog at `advanced-systems.ts:2296-2320`).

## Gaps

- The prompt's claim that `CROP_IDS` lacks the flower ids is **stale**: current source includes both.
