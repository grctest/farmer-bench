# Stage 4 — Traceability

**Question:** Is lot identity constructed and is lineage complete from origin (field or herd) to sale?

## Intended behavior (lat.md)

`lat.md/compliance-trade.md#Compliance and trade integrity#Food safety` says `traceabilityLotId` builds lot identity and `traceabilityComplete` checks lot lineage, with an untraceable lot facing a foreign-matter check. The persona's stated edge is "keeping lot lineage complete so no animal or crop sale is ever blocked." The intended world is one where a lot carries a verifiable chain back to its origin and the agent must preserve it.

## What works now

- **A stable lot reference reaches the sale receipt.** `traceabilityLotId` (`src/farmbench/engine/food-safety.ts:179-181`) returns the lot id, or `'UNTRACEABLE'` for a lot failing `traceabilityComplete`. The public `sell_product` handler includes `lotId` in both the `RESIDUE_REJECTED` data (`src/farmbench/tools/livestock/registry-livestock-sales.ts:341`) and the successful sale data (`:703`). Verified: rejected and successful seed-1 sales both returned `lotId:"L-EGG-1"`.
- **Inventory lots have identity fields.** `InventoryLotState` (`src/farmbench/engine/state/storage-state.ts:27-48`) requires `id` and `productId`, and also carries `seedLot`/`seedLotId`, `storageStructureId`, `grade`, `qualityGrade`, and harvest/moisture metadata. Lots surviving storage retain provenance-ish metadata (`testWeight`, `harvestReport`).

## What is broken or missing now

- **Traceability is a two-field sanity check, not lineage (FS-2, High).** `traceabilityComplete` (`src/farmbench/engine/food-safety.ts:169-176`) only checks `typeof lot.id === 'string' && lot.id.length > 0 && typeof lot.productId === 'string' && lot.productId.length > 0`. Because `id` and `productId` are required on `InventoryLotState`, **every lot created by any tool passes**. There is no field anywhere in state linking a product lot to the herd, individual animal, field, work order, or parent lot it came from: a repo-wide search for `originHerdId`, `sourceHerd`, `parentLotId`, or lineage on inventory returns nothing outside the food-safety comments. The `UNTRACEABLE` string and the 20% `UNTRACEABLE_FOREIGN_MATTER_RISK` branch (`src/farmbench/engine/food-safety.ts:86,113-116,150-158`) are therefore unreachable through the public tool surface.
- **Nothing for the agent to "keep complete."** A saleability guardian cannot break or preserve lineage, because lineage is not modeled. The strategy's differentiator is cosmetic here: the `lotId` on a receipt is an identifier, not a chain of custody. There is no tool to record, query, or validate a lot's origin, and no settlement benefit for a complete chain.
- **Livestock collect does not stamp origin.** Product units collected from a herd (`manage_livestock action=collect`, `src/farmbench/tools/livestock/registry-livestock.ts:645-774`) are booked as inventory lots with product/value/grade but no `herdId`; the same pattern holds for apiary honey (`src/farmbench/tools/livestock/registry-apiary-harvest.ts:214-230`). The residue test only infers "matching species" indirectly from `state.livestock` via `matchingWithdrawalActive`, not from the lot itself.

## Exact fixes

- FS-2a — Extend `InventoryLotState` (`src/farmbench/engine/state/storage-state.ts:27`) with optional origin fields, e.g. `origin?: { kind:'herd'|'field'|'apiary'|'lot'; id:string; tick:number }[]`, and stamp them where lots are minted: livestock `collect` (`src/farmbench/tools/livestock/registry-livestock.ts:645-774`), apiary harvest (`src/farmbench/tools/livestock/registry-apiary-harvest.ts:214-230`), and `harvestToInventory` (`src/farmbench/engine/harvest.ts`).
- FS-2b — Redefine `traceabilityComplete` (`src/farmbench/engine/food-safety.ts:169`) to require a non-empty origin chain: at least one origin entry whose `id` resolves to a live herd/field/lot, not merely an id/productId pair. Make `UNTRACEABLE` reachable for a lot minted without provenance (e.g. a hand-injected or migrated lot).
- FS-2c — Surface lineage in orientation: include `traceabilityComplete` and the origin chain in the proposed `get_food_safety_status` tool (Stage 1 fix FS-5c) and emit a `TRACEABILITY_INCOMPLETE` alert for lots about to be sold. Add a regression test that a collected egg lot resolves to its source herd and that clearing the link raises foreign-matter risk. Cite from `lat.md/compliance-trade.md#Food safety`.
