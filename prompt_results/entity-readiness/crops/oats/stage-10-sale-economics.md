# Stage 10 — Sale economics by quality grade (oats)

**Stage result: partially functional** (OA-01 High, OA-02 Medium).
Persona: seed `1`, `realism_v1`, `standard`, 365 d. Source-verified; runtime not re-probed.

## Complete trace

| Gate | Current reality | Exact source symbol | Evidence class |
|---|---|---|---|
| Exposed | `sell_spot`, direct/channel sale, specialty settlement and elevator/settle paths are registered once; `sell_product` redirects crop lots to crop-sale tools. | `tools/registry/markets-tool-sell-spot.ts#sellSpotToolEntries`, `markets-specialty.ts`, `market-channels.ts`, `logistics.ts`, `markets.ts#sell_product` | source-verified |
| Reachable | Channels from `markets.json`: `spot_elevator` (oats ✓), `food_hub` (oats ✓), `coop_contract` ✗, `direct_csa` ✗ (OA-02). `food_grade_oats` specialty programme exists with +75¢/bu. | `catalog/data/markets/markets.json`; `specialty-contracts.ts#SPECIALTY_PROGRAMME_TERMS` 765–789 | source-verified |
| Executed | Every outlet calls `settledLotPriceCents`; caller price keys echoed as ignored; grade, moisture, DON, dockage and contract standing drive the price. | `market-sale-paths.ts#settledLotPriceCents` (476), `#lotQualityPricingInputs` (185), `#qualityAdjustedPriceCents`; callers in spot/specialty/direct/logistics/contract paths | source-verified |
| Effective | `specialtyCropEconomicsBand`, grade ladder `GRADE_DISCOUNTS`, 400¢/bu catalog base, freight, shrink, moisture dockage, liens and collections all applied by each outlet; caller cannot set price. | `crop-quality.ts#specialtyCropEconomicsBand`; `grade-discounts.ts#GRADE_DISCOUNTS`; `elevator.ts#buildSettlementTicket`, `#elevatorMoistureDisposition`; `lender.ts#lienSaleGuard`; `marketing-contracts.ts#settleDueCollections` | source-verified |
| Effective | Buyer standing/reputation moves price once: `buyerStandingKey`, `applyReputationTermsToSettlement` (guarded `reputationAlreadyApplied`), `directPremiumPct` scaled by standing/100. | `buyer-standing.ts#buyerStandingKey`; `elevator.ts#applyReputationTermsToSettlement`; `direct-channels.ts#directPremiumPct` | source-verified |
| Effective | Lower grade / wetter lot earns less: `GRADE_DISCOUNTS` (high moisture 0.12, light test weight 0.08, feed 0.12, sample 0.15, sprout 0.25), 16% severe gate → `ELEVATOR_REJECTED`. | `grade-discounts.ts`; `markets-tool-sell-spot.ts` 505–529 | source-verified |
| Effective | Contract fallback factor 0.8 when no buyer signed; food-grade oats documents ungated (OA-01). | `timing-curves.ts#CONTRACT_FALLBACK_FACTOR=0.8`, `#contractSaleMode`; `settledLotPriceCents` ~582; `specialty-contracts.ts#specialtyIdentityGates` 1190–1255 | source-verified |
| Effective | Straw sale settles from persisted lot at catalog 12¢/kg through generic `sell_product`; distinct product id prevents double-counting with grain (once-key helpers dead — OA-06). | `bedding.json#straw-bedding`; `markets.ts#sell_product` 1001–1081; `market-sale-paths.ts#strawIncomeOnceKey` (no callers) | source-verified |
| Observable / recoverable | Failures return specific codes (`NO_SUCH_LOT`, `NON_BUSHEL_LOT`, `ELEVATOR_REJECTED`, `CROP_QUALITY_REFUSED`, `SALE_REQUIRES_LIEN_RELEASE`) with enabling tools; no silent cash mint. | `market-sale-paths.ts#saleRefusalFor/#refusedSaleDisposal`; `tool-codes.ts#CANONICAL_TOOL_ERROR_CODES` | source-verified |
| Settled / durable | Sale posts cash/crop-sales ledger once per lot id; receivables collected Nightly; NAV reads posted balances. | `ledger.ts#postLedgerEntry`; `marketing-contracts.ts#settleDueCollections`; `scoring.ts#scoreFarmRun` | source-verified |

## Evidence matrix

| Claim | Class | Source |
|---|---|---|
| 400¢/bu spot reference live | source-verified | `oats.json`, `scenario.ts#marketBasePrices` |
| one price authority, no caller price | source-verified | `settledLotPriceCents` callers |
| grade ladder / moisture dock / freight / shrink / lien | source-verified | `GRADE_DISCOUNTS`, `elevator.ts`, `lender.ts` |
| feed vs food grade settles differently | source-verified | `food_grade_oats` terms + `settledLotPriceCents` refusal/downgrade branches |
| OA-01: moisture/TW documents not gated | source-verified | `specialty-contracts.ts#specialtyIdentityGates` |
| OA-02: no co-op / CSA oats channel | source-verified | `markets.json#coop_contract/#direct_csa` |
| straw sale from persisted truth | source-verified | `bedding.json`, `sell_product` |

## Notes

The prior finding that caller-controlled pricing was fixed is confirmed current source;
not re-reported as open.
