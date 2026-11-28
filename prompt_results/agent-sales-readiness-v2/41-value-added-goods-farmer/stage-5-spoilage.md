# Stage 5 — Spoilage

**Works (source-verified).** `gradedLotSaleGate(state, lot, clock)` (`src/farmbench/engine/value-added-processing.ts:332-340`) returns `EXPIRED_PRODUCT` for a persisted `gradedSpoiled` lot and `WITHDRAWAL_ACTIVE` for an active withdrawal, reading only persisted fields so a caller cannot clear a hold through sale arguments. Batch spoilage is checked separately: `markets.ts:144-148` returns `EXPIRED_PRODUCT` when the lot's origin batch is `spoiled`, before any `sellSpotLot` call. So a spoiled batch genuinely cannot mint cash.

**Broken / missing (finding F-01, MEDIUM).** `markets.ts:171-179` maps the result of `finishedGoodSaleGate` to `WITHDRAWAL_ACTIVE` or, for *any* other block, `RESIDUE_REJECTED`. Because a graded-spoiled lot yields `EXPIRED_PRODUCT` from `gradedLotSaleGate`, the sale returns `RESIDUE_REJECTED` instead of the code the agent (and prompt) expects. The sale is still blocked (no cash), but the reason is wrong, so an agent may attempt a residue-clearing tool that cannot fix expiry.

**Fix.** Preserve `EXPIRED_PRODUCT` in the mapping at `markets.ts:173-179` (e.g. `saleBlock === 'EXPIRED_PRODUCT' ? 'EXPIRED_PRODUCT' : 'RESIDUE_REJECTED'`) and add a test asserting the code for a `gradedSpoiled` lot.

Grounding: `lat.md/compliance-trade.md` (shelf life / food safety), `lat.md/marketing-channels.md`, `lat.md/error-model.md`.
