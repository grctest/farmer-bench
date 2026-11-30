# Stage — Planting identity: no cross-crop alias — Flower seed and plug SKUs — Fully functional

Audited against current `src/` for entity `flower_seed_and_plugs`. Evidence classes: SV=source-verified, CA=committed-artifact, RP=runtime-probed, H=historical. Runtime was not re-probed; no dispatcher path is claimed to succeed.

## Evidence matrix

| Claim | Evidence | Source symbol | Result |
|---|---|---|---|
| requireSeedInventoryForPlantOrder gates plant order | SV | `input-market.ts:1306; registry-work-order-planting.ts:1254` | PASS |
| productId binds lot to seed-<cropId> | SV | `seedLotsForPlantOrder:1273; tool check:905-914` | PASS — oilseed sunflower lot refused for sunflower_flowers |
| relicenseSeedLot / refugeOrderGate live | SV | `input-market.ts:467,1187` | PASS |
| No bushel/oilseed alias for flower crops | SV | `seed-populations.ts#SEED_BUSHEL_CROP; waterStressCropIdFor` | PASS — flowers not added to bushel aliases |

## Complete trace

- **Tool**: Plant work order with seedLotId / cropId / varietyId.
- **Schema**: seedLotId alias set admitted; cropId required; caller lot id is validated against productId prefix.
- **Availability**: Gate withholds activation on INSUFFICIENT_INVENTORY with enablingTool.
- **Handler**: `requireSeedInventoryForPlantOrder` then `consumeSeedInventoryForPlantOrder` keyed on workOrderId (idempotent).
- **Mutation**: Seed consumed once; wrong-crop lot refused before state change.
- **Night**: Activation consumes the gated seed; shortage alerts generated from the gate.
- **State**: Consumption workOrderIds persist so retry cannot consume twice.
- **Observation**: INSUFFICIENT_INVENTORY discloses required/available quantity and enabling tool.
- **Ledger**: Seed expense consumed from the priced lot value once.

## Open findings for this stage

- No open finding: every applicable gate passes in current source (source-verified).

## Regression scenarios

- **Positive:** a correctly formed action reaches the handler, mutates the expected state once and is observable in the next read/NAV.
- **Negative:** a forged price, wrong crop, insufficient cash, invalid zone or blocked precondition is refused with a specific non-destructive code and a disclosed enabling tool.

## Renewal (current source)

Renewed 2026-11-30 by direct source read. This stage is **fully functional at source level** in current source; current symbol(s) verified: `crops.ts`, `economics.ts`, `products.ts`, `schemas.ts`, `seed-populations.ts`, `crop-completion.ts`. No open finding is carried by this stage in current source. No runtime provider or full suite was run.
