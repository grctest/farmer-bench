# Stage 3 - Completeness

Question: trace `traceabilityComplete`; does an incomplete chain change buyer acceptance or price?

## Evidence chain

- Authority: `src/farmbench/engine/food-safety.ts#traceabilityComplete` (`food-safety.ts:388-411`) requires a stable id/product and one origin reference: `seedLotId`, `processedFromLotId`, `seedLot`, `harvestReport`, a string `origin`, or a typed `origin.herdId`.
- Lot-consumption gate: `lotConsumptionBlock` (`food-safety.ts:861-905`) returns `TRACEABILITY_INCOMPLETE` with `enablingTool: 'record_chain_audit'` unless `requireTraceability: false`.
- Where it is enforced:
  - animal-product sale: `registry-livestock-sales.ts:767-782` refuses residue-tested products with untraceable lots (`TRACEABILITY_INCOMPLETE`);
  - finished goods: `finishedGoodSaleGate` (`value-added-processing.ts:536-552`);
  - spot/forage: `markets-tool-sell-spot.ts:417-426` and `markets.ts:737-745` pass `requireTraceability: residueTestRequired(lot.productId)`;
  - donation/neighbour: `community.ts:1462` uses the default (required).
- Farm-level chain audit is a different authority: `chainAuditReport(state).traceable` (`chain-audit.ts:41-98`) is used by `neighbourSaleBlock` (`community.ts:398`) and verification.

## What works

For residue-tested products and finished/donated goods, an incomplete lineage is a hard refusal with an enabling tool. For grain spot sales the lineage gate is deliberately relaxed, as the function docstring states (`food-safety.ts:375-387`).

## What is broken or missing

- **For the primary grain sale, lineage changes nothing.** `residueTestRequired` is false for grain crops, so `requireTraceability` is false and no price or acceptance term reads `traceabilityComplete`. The lens ("lineage reduces sale risk") holds only for animal products, finished goods and donation.
- The enabling tool named by the block is `record_chain_audit`, which repairs chain-duty records, not a lot's origin fields; an untraceable lot cannot be fixed by the suggested tool (see stage 7).
- `traceabilityComplete` accepts a bare string `origin` indefinitely ("legacy saves"), so the documented "typed herd reference" rule is not enforced for string origins.

## Agent impact

An agent selling grain gets no benefit from lineage records; an agent selling animal products must have lineage and is pointed at a tool that cannot create it.

## Fix

- If lineage is meant to matter for grain, apply a bounded premium or rejection-risk factor in `settledLotPriceCents` from `traceabilityComplete` (state-derived, not caller).
- Change the enabling tool in `lotConsumptionBlock` to the actual origin writer (e.g. the harvest/processing tool that stamps `harvestReport`/`processedFromLotId`), or add a `record_lot_origin` tool.
- Migrate legacy string origins and then remove the string branch.
