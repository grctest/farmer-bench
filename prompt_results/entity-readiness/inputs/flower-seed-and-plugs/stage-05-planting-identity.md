# Stage 5 — Planting identity: no cross-crop alias

## Scope

Verify `requireSeedInventoryForPlantOrder`, `refugeOrderGate`, `relicenseSeedLot` and
`isSeedProductId` bind a seed lot to the intended crop so oilseed `sunflower` cannot plant
`sunflower_flowers`, and a generic lot cannot plant either flower crop. Verify
`SEED_BUSHEL_CROP` / `waterStressCropIdFor` are not extended into flower aliases.

## Evidence matrix

| Gate | Result | Evidence |
|---|---|---|
| SKU → crop mapping | PASS | `input-market.ts#seedProductIdForCrop` = `seed-${cropId}`; `sunflower` → `seed-sunflower`, `sunflower_flowers` → `seed-sunflower_flowers`, `cut_flowers` → `seed-cut_flowers` |
| Explicit `seedLotId` identity (whole-field) | PASS | `registry-work-order-planting.ts` lines 1237-1251 rejects a lot whose `productId` is not the crop's seed SKU (`seed lot is not … seed`) |
| Explicit `seedLotId` identity (zoned) | **FAIL** | `createZonedPlantingWorkOrder` (line 1884+) never performs that product check; `seedLotsForPlantOrder` returns the named lot unconditionally |
| Implicit lot matching | FAIL for plugs | matches only `seed-${cropId}` / `seed-${cropId}::variety`; a `plug-*` lot never matches (FLW-01) |
| Wrong-crop via name | PASS | no alias collapses `sunflower` and `sunflower_flowers`; ids are distinct and prefix-exact |
| `SEED_BUSHEL_CROP` alias | PASS | table in `seed-populations.ts:89` has no flower entries; `seedPoundsPerBushel('cut_flowers')` → null |
| `waterStressCropIdFor` | PASS | `engine/yield.ts:243` returns the flower id itself; no oilseed fallback |
| `refugeOrderGate` | PASS (not applicable) | `refugeRequirementForSeedProduct` returns undefined for flower SKUs → `OK`, `required: false`; no spurious trait/refuge rule |
| `relicenseSeedLot` | **FAIL** | `relicenseSeedLot` (line 528) blindly sets `traitLicensed: true`; the `relicense_seed` tool accepts any lot with a `seedLot` (inputs.ts:525-575) — no crop/hybrid restriction (FLW-03) |
| Trait seed identity | PASS | trait seed is stamped `specialtyIdentity` with `approvedSkuId`; `seedLotPlantingEligibility` checks it |
| Destructive rejection | PASS | `requireSeedInventoryForPlantOrder` returns `INSUFFICIENT_INVENTORY` with `enablingTool: 'order_input'` and does not mutate state |

## Trace

1. Caller invokes `plant_field` with `cropId: 'cut_flowers'` (or `sunflower_flowers`).
2. `createPlantingWorkOrder` resolves the crop via `CropId`/`isCatalogCropId`.
3. `resolveSeedInventory` (line 453) and `seedLotsForPlantOrder`
   (`input-market.ts:1387`) select lots:
   - named `seedLotId` → returns that lot by id with no crop check;
   - otherwise matches `lot.productId === seed-${cropId}` or
     `lot.productId.startsWith(seed-${cropId}::)`.
4. Whole-field path: `registry-work-order-planting.ts:1237` validates a named lot's
   product belong to the crop. Zoned path: no equivalent.
5. `requireSeedInventoryForPlantOrder` (`input-market.ts:1420`) compares available quantity
   to `seedUnits`; shortfall → `INSUFFICIENT_INVENTORY` + `enablingTool: order_input`.
6. `consumeSeedInventoryForPlantOrder` (`input-market.ts:1490`) draws down matched lots and
   records `workOrderId` in `extendedSystems.inputMarketSeedConsumption.workOrderIds`
   (idempotent).
7. Scheduler (`engine/scheduler/index.ts:1465`) re-runs the same gate before activating a
   queued order and emits `SEED_INVENTORY_SHORTFALL` (enabling tool `order_input`) when
   short.
8. `applyPlantCompletion` (`crop-completion.ts:785`) creates the stand with the resolved
   crop id — no alias mapping.

## Findings

- **FLW-05 (Critical)** — a named `seedLotId` bypasses the crop prefix check on the zoned
  planting path: `sunflower` oilseed seed can be consumed as `cut_flowers` / `sunflower_flowers`
  seed when passed explicitly. This is a silent cross-crop alias that breaks the core
  planting-identity constraint.
- **FLW-01/FLW-04** — plug lots cannot be matched to the crop at all; plug is outside
  `isSeedProductId`.
- **FLW-03** — `relicenseSeedLot` has no crop/hybrid applicability check.

## Fixes

- In `src/farmbench/engine/input-market.ts#seedLotsForPlantOrder`, when `seedLotId` is
  provided, also require `lot.productId === seedProductIdForCrop(cropId)` or its
  `::variety` form (and accept `plug-${cropId}` when plug is enabled).
- Mirror the whole-field identity check (lines 1237-1251) in
  `createZonedPlantingWorkOrder` in `src/farmbench/tools/registry-work-order-planting.ts`
  before `requireSeedInventoryForPlantOrder`.
- Restrict `relicenseSeedLot` to lots whose product carries a trait/hybrid flag.

## Regression scenarios

- Positive: a `seed-cut_flowers` lot satisfies a `cut_flowers` plant order; a
  `seed-sunflower` lot does not.
- Negative: passing the `seed-sunflower` lot id to `plant_field` with
  `cropId: 'sunflower_flowers'` must return a `VALIDATION_ERROR` naming the product
  mismatch (currently returns OK on the zoned path); passing a generic/undeclared seed id
  returns `UNKNOWN_ID`.

## Status

- Evidence class: **source-verified**
- Runtime probe: not performed
- Outcome: **Not fully functional** (cross-crop bypass on the zoned path; plug unreachable)
