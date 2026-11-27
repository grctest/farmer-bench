# Stage 5 — Planting identity: no cross-crop alias

**Gate result:** Exposed ✓ (generic gate) · Reachable ✗ · Executed ✗ · Effective ✗ · Observable ✗ · Settled ✗ · Repeatable ✗ → **Not functional** (SEED-04, SEED-05, SEED-06).

## Persona

Seed `1`, `standard`, default opening, 365-day horizon. **source-verified** current code; **committed-artifact** intent from `lat.md/catalog-domains.md`, `lat.md/crops.md`. Runtime not re-probed.

## Evidence matrix

| Claim | Source symbol (file:line) | Evidence class | Gate |
|---|---|---|---|
| `requireSeedInventoryForPlantOrder` gates plant orders on real seed quantity | `input-market.ts#requireSeedInventoryForPlantOrder:1297-1349` | source-verified | Effective ✓ (quantity only) |
| `seedProductIdForCrop` derives `seed-${cropId}` | `input-market.ts:1255-1257` | source-verified | Effective (no alias guard, SEED-06) |
| **Caller `seedLotId` early-returns before any productId check** | `input-market.ts#seedLotsForPlantOrder:1260-1274` (line 1267) | source-verified | **Effective ✗** (SEED-04) |
| `consumeSeedInventoryForPlantOrder` stamps work-order id to prevent reuse | `input-market.ts#consumeSeedInventoryForPlantOrder:1355-1370` | source-verified | Settled ✓ (generic) |
| `seedSkuGateMet` enforces specialty SKU identity for known programmes | `specialty-contracts.ts#seedSkuGateMet:564` | source-verified | Effective (no flower programme) |
| `refugeOrderGate`/`REFUGE_ENABLING_TOOL` bind refuge identity | `input-market.ts:1084,1178-1229` | source-verified | Effective (no flower programme) |
| No flower SKU or crop id → no enabling path | `schemas.ts:43`; `catalog/data/products/` | source-verified | Reachable ✗ (SEED-05) |
| Alias-capable seams are keyed by known ids only | `seed-populations.ts#SEED_BUSHEL_CROP:89-98`; `yield.ts#waterStressCropIdFor:209-229` | source-verified | Effective ✗ (SEED-06) |

## Full trace

- **Public tool / action + schema.** `plant_field` in `tools/registry-work-order-planting.ts`; seed gate called from that handler. Schemas generated at `tools/input-schema-fallbacks.ts:881`, validated at `runner/tool-validation.ts:39`.
- **Registration / availability predicate.** `tools/registry.ts:714`; a flower plant order fails `CropIdSchema` before reaching the gate.
- **Handler.** `seedLotsForPlantOrder:1260` filters inventory: caller `seedLotId` short-circuits identity checks (`:1267`), otherwise productId/variety are checked (`:1269-1272`); `requireSeedInventoryForPlantOrder:1297` gates on quantity; `consumeSeedInventoryForPlantOrder:1355` consumes once.
- **Engine mutation.** Generic gate/consume mutates `state.extendedSystems.inputMarketSeedConsumption`; no flower order.
- **Scheduler / Night caller.** `scheduler/index.ts:234` binds operator; `scheduler/work-orders.ts:16` vocabulary.
- **Persisted state and invariants.** `InventoryLotState.productId` and consumed work-order ids validated at `state/invariants.ts:102`; no flower lot.
- **Observation / alert.** `REFUGE_ENABLING_TOOL` disclosed for known programmes; no flower notice.
- **Ledger / NAV settlement.** Seed expense posts at planting for known crops; no flower sale.
- **Exact symbols.** `input-market.ts:1084,1178,1255,1260,1267,1297,1328,1355`; `specialty-contracts.ts:564,610`; `seed-populations.ts:89`; `yield.ts:209`.

## Defects

SEED-04 (High): caller-lot identity bypass. SEED-05 (High): no flower enabling tool. SEED-06 (High): no oilseed-alias guard.
