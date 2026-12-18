# Stage 5 — Traceability

**Question:** check `traceabilityComplete`; does an incomplete chain change
acceptance, or only emit a notice?

## What the docs say

- `lat.md/compliance-trade.md` (Food safety): `traceabilityComplete` checks lot
  lineage; `traceabilityLotId` builds lot identity; the shared
  `lotConsumptionBlock` gate is reused by donation and neighbour sales.
- `lat.md/scoring.md` (Settlement trust boundaries): identity resolves before any
  read; `traceabilityCreditCents` is an optional NAV bucket produced by the
  verification/chain-audit authority.

## Live-caller chains (verified)

`src/farmbench/engine/food-safety.ts#traceabilityComplete`:

- `#lotConsumptionBlock` (option `requireTraceability`, default true) →
  - `markets-tool-sell-spot.ts` (`sell_spot`, passes
    `requireTraceability: residueTestRequired(lot.productId)`, ~line 431),
  - `tools/registry/community.ts` (donation, ~1468),
  - `tools/registry/market-channels.ts` (neighbour/direct, ~896),
  - `tools/registry/markets.ts` (`sell_forage`, ~749).
- `tools/livestock/registry-livestock-sales.ts` rejects untraceable product lots
  before residue testing (~757-762).
- `engine/value-added-processing.ts#finishedGoodSaleBlock` refuses finished goods
  with incomplete lineage (called from the processing/sale path, ~641).
- `residueTestAcrossLots` uses it to raise the foreign-matter risk from 0 to 0.2
  (`food-safety.ts` ~382).
- Readouts: `get_food_safety_status` (`saleBlock`), `get_lot_provenance`
  (`traceable`, `provenanceLotId`), `SaleableLotObservation.traceable`.

## Verdict

**Works as a hard gate on the shared consumption outlets, with two scope limits.**

- It is a refusal, not a notice: `TRACEABILITY_INCOMPLETE` is returned with
  `enablingTool: 'record_chain_audit'` before any cash moves.
- M-11 (Low): `settle_elevator`
  (`src/farmbench/tools/registry/logistics.ts`) never calls
  `lotConsumptionBlock`; it checks only graded-lot shelf life/withdrawal, liens,
  elevator location and buyer standing. Grain traceability is therefore only
  enforced on the spot/direct/donation/livestock-product outlets.
- In practice the predicate is almost always true for harvested grain:
  `traceabilityComplete` accepts `harvestReport !== undefined`, and the harvest
  completion path always passes one. The gate binds on lots without a
  harvest report/seed lot/origin (e.g. some bought or processed lots), so its
  365-day bite in this lens is narrow.
- The NAV side is separate and is not a sale gate: the traceability credit
  bucket reads `extendedSystems.verification.traceabilityCreditCents` and stays
  neutral until a chain audit writes it (`engine/scoring.ts`,
  `environmentalQualityBreakdown`).

## Fix

- Decide the elevator policy explicitly. If bushel grain may bypass lineage,
  say so in `lat.md/compliance-trade.md`; otherwise call
  `lotConsumptionBlock(lot, clock, {requireTraceability: true})` in
  `settle_elevator` and name the enabling tool in the refusal.
- Surface `traceabilityLotId` and the persisted residue result together in
  `get_food_safety_status` so an agent sees the same gate the sale will apply.

## Evidence

Source-verified: `engine/food-safety.ts#traceabilityComplete`,
`#traceabilityLotId`, `#lotConsumptionBlock`, `#residueTestAcrossLots`;
`tools/registry/markets-tool-sell-spot.ts`; `tools/registry/markets.ts`;
`tools/registry/community.ts`; `tools/registry/market-channels.ts`;
`tools/livestock/registry-livestock-sales.ts`;
`engine/value-added-processing.ts#finishedGoodSaleBlock`;
`tools/registry/w3-read-tools.ts#get_food_safety_status`;
`tools/registry/quotes.ts#get_lot_provenance`;
`tools/registry/logistics.ts` (`settle_elevator`).
