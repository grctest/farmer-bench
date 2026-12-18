# Gate 8 — Valued and refused correctly (corn_early)

Verdict: **Partial** (source-derived; runtime not re-probed).

Run identity: seed 1, ruleset standard, observability full, livestock detail herd,
perturbation baseline, difficulty standard, stance pragmatist, 365-day horizon.

## Trace tuple

| Required field | Evidence |
|---|---|
| Public tool/action and schema | `sell_spot`, `settle_elevator`, `sell_direct`, `sign_specialty_contract`, `settle_specialty_contract`, `sell_product` redirect, donation/forced-sale outlets, `sign_marketing_contract`. |
| Registration and availability predicate | `registry.ts#availableToolsForState`; crop-sale redirect `market-sale-redirect.ts#cropSaleRedirectFor` steers a raw crop lot from `sell_product` to `sell_spot`/`settle_elevator`/`sell_direct`. |
| Handler | `markets-tool-sell-spot.ts#sellSpotToolEntries`; `logistics.ts` `settle_elevator`; `markets-specialty.ts` specialty settlement; `markets.ts#sellSpotLot`. |
| Engine mutation | Inventory lot consumed pro-rata; cash/receivables and `crop_sales` posted; lot quality stamps read, never written by the caller. |
| Scheduler/Night caller | Sale tools are interactive; Night limit orders share `settledLotPriceCents` (`settleLimitOrdersNight`). |
| Persisted state | Lot `grade`, `moisturePct`, `testWeight`, `donRiskPct`, `bruisePct`, `specialtyIdentity`, `storageQuality`, `refusalReason`, `incomePostedStamp`. |
| Observation/alert | Quote/readout tools and sale previews; refusal codes on the sale result. |
| Recovery action | Dry, isolate, sample, file documents, appeal standing, dispose. |
| Buyer/disposal gate | `settledLotPriceCents`, `elevator.ts#assertLotSaleable`, `buyer-standing.ts#buyerStandingBlock`, `storage-logistics.ts#storagePestBuyerGate`, `lender.ts#lienSaleGuard`, `drying.ts#effectiveGradeForLot`, `specialty-contracts.ts#specialtyIdentityGates`. |
| Ledger/NAV settlement | `postLedgerEntry` cash/crop_sales; NAV inventory bucket drops by the consumed lot value. |
| Exact source symbol | `settledLotPriceCents`, `spotQuoteForLot`, `sellSpotLot`, `assertLotSaleable`, `effectiveGradeForLot`, `buildSettlementTicket`, `specialtyIdentityGates`, `isCornEarlyVariety`. |
| Evidence class | source-verified. |

## Valuation and refusal checks

| Check | Result |
|---|---|
| 195 bu/ac ceiling | **Kept.** The stand's `yieldPotentialPerAcre` is built from `corn_early.json#yield_ceiling` (195) through `yield.ts#yieldPotential`; no alias substitutes `corn`'s 220. The 95RM SKU multiplies by 0.96, not up. |
| 460¢/bu reference | **Kept as one market.** `markets.ts#marketCrop` maps `corn_early → corn`; the opening market seeds only `corn` (`scenario.ts` lines 643–651), so the hybrid and corn share one quote. Its own `base_price` 460 is used for stand valuation only and equals corn's. |
| Moisture and shrink | The `corn` handling profile is used for `corn_early` at harvest, elevator shrink, drying and mycotoxin (`crop-completion-harvest.ts` lines 738–742; `logistics.ts` lines 1636–1639). |
| Mycotoxin | `mycotoxinRiskIndex` ≥50 makes the lot `sample` at spot, elevator, direct and Night fills (`effectiveGradeForLot`). |
| IP identity | `ip_corn` with a persisted `corn_early` variety is blocked on the seed-SKU alias unless the off-type sample is inside 2% (`specialty-contracts.ts` lines 1203–1211). |
| Zoned lot identity | **Lost.** `harvestZone`/the zone commit writes grade/moisture/test weight but not `varietyId` or `specialtyIdentity` (`crop-zone-commit.ts` lines 1189–1240 vs `harvest.ts` lines 937–961). The identity gate falls back to the seed-chain product id (`markets-specialty.ts` lines 306–308). Finding F10. |
| Disease evidence | **Lost on the zoned path.** `settleZonedHarvest` has no corn branch, so `infectionPressure` never enters `valueFactor` or the grade ceiling. Finding F4. |
| Frost at harvest | `corn_early` is a frost-tender crop (2 °C) so `frostHarvestGate` can require an override; full-season `corn` is not in the table and is never gated. This is the same asymmetry as F1. |
| Refusal cannot be cleared by a caller label | `effectiveGradeForLot` and `settledLotPriceCents` read persisted lot truth first; `LOT_OUTLET_OVERRIDE_KEYS` are echoed as ignored. |

The gate is Partial because two of the evidence sources the outlet should read
(identity and disease) are not persisted by the default harvest path, and the
frost gate is asymmetric.
