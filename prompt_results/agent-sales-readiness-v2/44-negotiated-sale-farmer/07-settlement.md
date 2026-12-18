# Stage 7 - Settlement

Question: does `settle_negotiated_sale` post real cash or a receivable at the agreed price?

## What works

- **source-verified** The tool is registered and reachable: `settleNegotiatedSaleTool`
  (`advanced-systems.ts:606-833`) is part of `advancedSystemsToolEntries` (`:3077-3082`), which
  `tools/registry.ts` spreads into `TOOL_REGISTRY` (`:207-209`); it has no availability predicate
  and phase `'*'`.
- **source-verified** It requires an accepted output session, resolves the subject lot, refuses a
  caller lot different from a real subject lot, checks the offer unit when the offer named one,
  caps quantity at the lot, and raises `INVENTORY_SHORT` otherwise (`:651-735`).
- **source-verified** It blocks a blacklisted counterparty through `buyerStandingBlock` before the
  sale (`:767-779`) and settles through `sellSpotLot` with the agreed price (`:780-798`), then
  records the sale against the buyer's standing key with `recordBuyerSale` (`:799-803`).
- **source-verified** `sellSpotLot` consumes the lot and posts a balanced cash/crop-sales ledger
  entry (`engine/markets.ts:932-1138`); the negotiated path is cash-only (`settlementAccount:
  'cash'`), so there is no receivable variant.
- **probe** Seed `'1'`, 1,000 kg of L-003: settlement returned `OK`, cash moved from `10,000,000`
  to `10,012,000` cents, and the L-003 lot was removed. The session is then stamped
  `note: 'settled'`.

## What is broken or missing for an agent

- **source-verified + probe** **No lien guard.** `settle_negotiated_sale` never calls
  `lienSaleGuard`/`lienSaleStatusForLot`, while `sell_spot` (`markets-tool-sell-spot.ts:218-248`),
  the Night limit fill (`market-system.ts:1561`), specialty, direct, manure, machinery, structures,
  leases and diversification all do. In the probe, `lienSaleGuard` returned
  `SALE_REQUIRES_LIEN_RELEASE` for a collateral-pledged L-003, yet `settle_negotiated_sale` sold it
  for 12,000 cents. This is a direct collateral-bypass.
- **source-verified** **No shared lot safety gate.** The handler never calls
  `lotConsumptionBlock`/`lotGradeHoldQuarantineBlock` (`engine/food-safety.ts:590-625`), so an active
  residue hold, quarantine, unsound grade, egg contamination or persisted `refusalReason` does not
  block the sale. `sell_spot` checks it at `markets-tool-sell-spot.ts:428-447`.
- **source-verified** **No grade/quality settlement.** Because the handler passes an
  `authoritativePriceCentsPerUnit`, `sellSpotLot` skips `spotQuoteForLot`
  (`engine/markets.ts:1014-1031`), which is where grade discounts, the crop refusal matrix, buyer
  standing, docks and the bushel/unit gate live (`market-sale-paths.ts:476-718`). The negotiated
  price therefore bypasses the same quote every other outlet uses.
- **source-verified** **No byproduct gate, no certification premium, no sale friction.** The
  `byproductSaleGate`, `resolveCertificationSale` and `spotSaleFrictionCents` calls that the spot
  handler performs are absent from the negotiation handler (grep of `advanced-systems.ts` finds no
  `lien`, `lotGradeHold`, `byproduct`, `spotQuoteForLot`, `certification` or `friction`).
- **source-verified** For a `sample`-grade lot the sale settles at the raw mark, not the agreed
  price (`markets.ts:1036-1039`), while the response reports the agreed price
  (`advanced-systems.ts:823`). A sample lot therefore gets the full market mark - above its
  ordinary sample-grade spot quote - and the agent is told a different number than it received.
- **source-verified** The public session readout does not include `note`
  (`advanced-systems-negotiation.ts:32-54`), so after a successful settlement the session still
  reads `accepted`; after an out-of-band rejection it reads `refused` with no published reason.

## Fixes

1. In `settleNegotiatedSaleTool`, before pricing: `lienSaleStatusForLot(state, lot.id)` and return
   `SALE_REQUIRES_LIEN_RELEASE` with `pay_off_lien`/`release_lien` (same shape as `sell_spot`).
2. Call `lotConsumptionBlock(lot, state.clock, { seed, requireTraceability: residueTestRequired(...) })`
   and `byproductSaleGate(lot.productId)` before settlement.
3. Anchor the fair price and band on `spotQuoteForLot` (grade/dock/standing adjusted), not raw
   `marketPrice`, and settle through `settledLotPriceCents` inputs rather than an authoritative
   override. If a private treaty is intended, cap it at the canonical quote instead of 2x the raw
   mark.
4. Report the actual settled unit price (or refuse sample-grade lots).
5. Publish `note`/a settlement status on the public session projection.
