# Stage 5 - Traceability: does an incomplete chain change acceptance or only emit a notice?

## What the loop needs

`lat.md/compliance-trade.md` says "Residue tests, withdrawal periods, and lot traceability gate animal and crop sales." An incomplete chain should therefore block or reprice a sale, with an enabling tool to fix it.

## Source trace

`src/farmbench/engine/food-safety.ts#traceabilityComplete(lot)` requires a stable id + product id and an origin: seed lot, processed-from lot, harvest report, string origin, or typed `origin.herdId`. A cosmetic object without `herdId` does not count; a bare string origin is accepted for legacy saves by design (source comment lines 375-387).

Caller chain:

- **Hard gates:** `src/farmbench/tools/livestock/registry-livestock-sales.ts:769-782` returns `TRACEABILITY_INCOMPLETE` (enabling `manage_livestock action:inspect`) for residue-tested livestock products with untraceable lots; `src/farmbench/engine/value-added-processing.ts:549` refuses a processing batch whose source lot is untraceable.
- **Advisory reads:** `src/farmbench/tools/registry/food-safety-residue-lab.ts:134`, `src/farmbench/tools/registry/quotes.ts:641`, `src/farmbench/tools/registry/w3-read-tools.ts:455`, `src/farmbench/engine/observe-views.ts:946` (`traceable` on the saleable lot).
- **Grain sale paths:** `settledLotPriceCents` does not read traceability; the source comment explicitly says not to add it as a second sale-path gate for grain (lines 383-387).

## What works

- Livestock products that require residue testing cannot be sold untraceable, and the block names the enabling tool.
- Traceability is visible per lot and used for the receipt's provenance id (`traceabilityLotId`).

## What is broken or missing

- For grain/crop lots, traceability is observation-only (F-15-04). That is deliberate per the code comment but contradicts the plain doc sentence "gate animal and crop sales". In practice harvested lots always carry a `harvestReport`, so the gate would rarely bind - but purchased or processed lots could be untraceable and still sold.

## Fix

Either narrow the doc to "gate residue-tested animal-product and processing sales", or add the same `TRACEABILITY_INCOMPLETE` gate to the grain outlets with an enabling tool. Do not leave the doc and code disagreeing.
