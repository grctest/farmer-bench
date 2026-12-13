# Stage 3 - Seed

Ordering catalog seed with refuge declarations, licensing, delivery timing and persisted seed identity. Evidence **source-verified**; runtime not re-probed.

## Evidence matrix

| Gate | Detail | Source symbol | Evidence | Verdict |
| --- | --- | --- | --- | --- |
| Exposed | `order_input` and `relicense_seed` registered once | `src/farmbench/tools/registry/inputs.ts#inputsToolEntries` (`relicense_seed` at `:516`) | source-verified | Pass |
| Catalog seed | `seed-potato`/`seed-sugar_beet` style products exist in the seed catalog with units; specialty seed SKUs come from the input catalog | `src/farmbench/catalog/data/products/seed.json` | source-verified | Pass |
| Refuge gate | `refugeOrderGate` echoes caller `refugeAcres`/`refugeTotalAcres` as `ignoredArgs`, checks the persisted refuge seam against `REQUIRED_REFUGE_PCT` (20%), and returns `REFUGE_REQUIRED`/`REFUGE_SHORTFALL` with `order_input` as enabling tool | `src/farmbench/engine/input-market.ts#refugeOrderGate`, `#REQUIRED_REFUGE_PCT` | source-verified | Pass |
| Refuge advisory | `seedOrderRefugeCheck` reports `refugeChecked`/`refugeCompliant` and a `SEED_REFUGE_SHORTFALL` notice without gating the sale | `input-market.ts#seedOrderRefugeCheck` | source-verified | Pass |
| Delivery | Inputs deliver next morning; `deliverDueInputOrders` moves paid orders into inventory; planting before delivery is `NEEDS_INPUT_DELIVERY` | `input-market.ts#deliverDueInputOrders` | source-verified | Pass |
| Seed identity | Planting requires real seed inventory and resolves the seed lot from state, so a caller attestation cannot replace persisted identity | `input-market.ts#requireSeedInventoryForPlantOrder`; `src/farmbench/tools/registry-work-order-planting.ts#createPlantingWorkOrder` | source-verified | Pass |
| Saved-trait licensing | A saved-trait seed is blocked/fined through `stewardshipAudit`; `relicense_seed` is the recovery tool | `src/farmbench/engine/specialty-contracts.ts#stewardshipAudit`; `inputs.ts:516` | source-verified | Pass |
| Schema aliases | `refugeAcres`/`refugeTotalAcres` aliases are expressible through the fallback schema table | `src/farmbench/tools/input-schema-fallbacks.ts#TOOL_ARG_KEYS_BY_NAME`, `#fallbackArgKeysFor` | source-verified | Pass |
| Rejections | Insufficient cash, refuge shortfall and delivery-not-arrived are specific codes with unchanged state | `inputsToolEntries`; `refugeOrderGate` | source-verified | Pass |

## Notes

- Caller refuge declarations are attestations: the gate reads the persisted refuge seam and echoes the caller values, so a caller cannot claim compliance (source-verified).
- Seed is consumed only after delivery and at planting/work-order completion, not at order time (source-verified).
