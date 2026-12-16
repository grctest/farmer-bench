# Stage 3 — Completeness

Question: trace `traceabilityComplete`; does an incomplete chain change buyer acceptance or price?

## What works

- **source-verified** `traceabilityComplete(lot)` (`src/farmbench/engine/food-safety.ts:379`)
  requires a stable lot/product id plus at least one origin marker: `seedLotId`,
  `processedFromLotId`, `seedLot`, `harvestReport`, string `origin`, or `origin.herdId`.
- **source-verified** It is a hard gate on livestock product sales: an untraceable lot returns
  `TRACEABILITY_INCOMPLETE` with `enablingTool: 'manage_livestock action:inspect'` before any
  residue draw (`src/farmbench/tools/livestock/registry-livestock-sales.ts:743-757`).
- **source-verified** It is a hard gate on value-added processing: a batch whose source lot is
  missing lineage is refused (`src/farmbench/engine/value-added-processing.ts:641`).
- **source-verified** Finished-good sales consult `finishedGoodSaleGate`, whose
  `TRACEABILITY_INCOMPLETE` block is reported at the sale path
  (`src/farmbench/engine/food-safety.ts:404-409`, consumed in `value-added-processing.ts`).

## What is broken

- **source-verified** Ordinary crop spot/elevator/direct/forward sales do not consult
  `traceabilityComplete`; a grain lot with no origin fields still sells. The gate applies to
  animal-product and finished-good outlets only.
- **source-verified** An incomplete chain does not change the *price* anywhere; it only blocks or
  lets the sale through. There is no traceability premium.

Fix direction: if lineage is meant to reduce rejection risk generally, route the same gate into the
grain outlets (or document that it is deliberately animal/finished-good-only).
