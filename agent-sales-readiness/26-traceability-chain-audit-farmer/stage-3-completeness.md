# Stage 3 — Completeness

The pivotal question: does an incomplete chain change buyer acceptance or price? **Only partially, and not through chain audits.** `traceabilityComplete` is a real gate in the sense that livestock `sell_product` feeds its result into the seeded residue test, where `traceable:false` raises foreign-matter rejection risk from 0% to 20%. But the function tests lot *metadata*, never `state.chainAudit`, and no crop sale path calls it at all. Recording custody records cannot make a chain "complete" in the sense the persona needs.

## What works

- `traceabilityComplete` (`src/farmbench/engine/food-safety.ts#traceabilityComplete:179-198`) is a concrete predicate: non-empty `id` and `productId`, plus at least one of `seedLotId`, `seedLot`, `harvestReport`, a string `origin`, or an `origin` object containing a non-empty string. [[lat.md/compliance-trade#Compliance and trade integrity#Food safety]]
- Its one production caller wires it into the live sale path: `src/farmbench/tools/livestock/registry-livestock-sales.ts:269-281` sets `traceable: testedLot !== undefined && traceabilityComplete(testedLot)` for `residueTestOutcome`.
- `residueTestOutcome` (`food-safety.ts:98-172`) turns `traceable === false` into `UNTRACEABLE_FOREIGN_MATTER_RISK = 0.2` (`:92,119-122`); traced lots get 0% foreign-matter risk. This is a genuine change in rejection probability, with a seeded, lot-id-stabilised draw (`:123-146`).
- `traceabilityLotId` (`:219-221`) reports `UNTRACEABLE` in both the rejection receipt (`registry-livestock-sales.ts:344`) and the success receipt (`:706`).

## What is broken or missing for an AI agent

- **Chain records are invisible to completeness.** `traceabilityComplete` reads only the lot object; there is no reference to `state.chainAudit`, `chainAuditReport` or any duty row. A fully audited lot and an unaudited lot with the same metadata get the same verdict. [[lat.md/compliance-trade#Compliance and trade integrity#Chain audit and verification]]
- **Completeness never reaches grain sales.** Grepping `src/farmbench/engine/{markets,market-system,market-sale-paths,elevator}.ts` and `src/farmbench/tools/registry/markets.ts` for `traceab|residue|chainAudit` returns no matches. `sell_spot` settles a graded lot via `sellSpotLot` (`src/farmbench/tools/registry/markets.ts:185-193` and `src/farmbench/engine/markets.ts#sellSpotLot`); `settle_elevator` prices with the grade table (`src/farmbench/tools/registry/logistics.ts:756-763`). A harvested grain lot's `harvestReport` (written optionally by `harvestToInventory`, `src/farmbench/engine/harvest.ts:333-378`) therefore has no sale effect.
- **The processed-good completeness gate is dead.** `finishedGoodSaleBlock` (`food-safety.ts:207-216`) returns `TRACEABILITY_INCOMPLETE` for untraceable processed goods, but has **no production caller** (only `tests/unit/engine/v3-finance-wiring.test.ts:47,270-277`). Processed goods are routed earlier to `sellFinishedGoodLot` (`src/farmbench/tools/registry/markets.ts:95-151,1048-1077`), which calls `sellSpotLot` directly with no traceability or residue check.
- **The lineage fields the engine writes are not the ones the predicate reads.** Cull/processing lots have only `id/productId/quantity/unit/valueCents/grade` (`src/farmbench/tools/registry/animal-care.ts:955-961`); processed lots write `processedFromLotId` (`src/farmbench/engine/value-added-processing.ts:459-467`), which `traceabilityComplete` ignores. Only `collectLivestock` writes `origin` (`src/farmbench/tools/livestock/registry-livestock.ts:834`). Most saleable lots are untraceable by construction, and the agent has no tool to fix them.
- **No realized-price effect on success.** `productQualityMultiplier` in `sell_product` is built from grade, honey grade and shell quality (`registry-livestock-sales.ts:224-254`), not traceability. A complete chain can only avoid a rejection; it cannot lift the quoted price.

## How to fix

1. Make `traceabilityComplete` consult the audit record for the lot's chain/duty ids (or accept a `records` argument from `state.chainAudit`) so a recorded custody chain genuinely reduces foreign-matter risk.
2. Route the `sellFinishedGoodLot` branch through `finishedGoodSaleBlock` and `residueTestOutcome`, and extend `traceabilityComplete` to treat `processedFromLotId` as valid origin. Delete or wire the dead helper so there is one live gate.
3. Wire `sell_spot` / `settle_elevator` to a traceability check so grain lineage has a sale effect, passing `counterpartyStanding` through the existing `settledLotPrice` seam (`src/farmbench/engine/market-sale-paths.ts:110-135`).
4. Add a fixed-seed test comparing a traced and untraced lot of the same product, asserting different rejection/fine outcomes and a lower realized cash in the untraced arm.

## Evidence

Source-verified: `food-safety.ts:92,98-172,179-198,207-216,219-221`; `registry-livestock-sales.ts:224-254,269-281,344,706`; `markets.ts:95-151,185-193,1048-1077`; `logistics.ts:756-763`; `harvest.ts:333-378`; `animal-care.ts:955-961`; `value-added-processing.ts:459-467`; `registry-livestock.ts:834`; `v3-finance-wiring.test.ts:47,270-277`. Runtime seed-1 comparison probe unavailable (see folder README).
