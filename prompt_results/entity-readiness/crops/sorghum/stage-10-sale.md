# Stage 10 — Sale economics by quality grade

**Outcome:** partially functional (source-verified). Spot settlement and the IP sorghum
programme are live and engine-priced at the 450¢/bu reference, but sorghum is absent
from the co-op contract, direct-CSA and food-hub channel `crop_ids`, so those outlets
refuse a sorghum lot (**F-02, High**).

## Evidence matrix

| Check | Evidence class | Source symbol / path | Status |
|---|---|---|---|
| Spot reference 450¢/bu (not corn's 460¢/bu) | source-verified | `sorghum.json` `base_price.amount_cents: 450`; live override via `createMarketState(basePricesCents)`; fallback `DEFAULT_PRICE_PROFILES.sorghum.basePriceCents: 500` disagrees | **F-08 (Low)** |
| Sorghum accepted at `spot_elevator` | source-verified | `catalog/data/markets/markets.json` `spot_elevator.crop_ids` includes `sorghum` | pass |
| Sorghum refused at `coop_contract` / `direct_csa` / `food_hub` | source-verified | `markets.json` channel `crop_ids` omit `sorghum` | **F-02 (High)** |
| `specialtyCropEconomicsBand` covers sorghum | source-verified | `crop-quality.ts#SPECIALTY_BAND_SPREAD.sorghum`; `observability.ts`, `profit-levers.ts` | pass |
| `settledLotPriceCents` prices the lot from persisted state | source-verified | `market-sale-paths.ts#settledLotPriceCents` | pass |
| `buildSettlementTicket` | source-verified | `elevator.ts#buildSettlementTicket` | pass |
| Contract settlement + `ip_sorghum` premium 40 c/bu | source-verified | `specialty-contracts.ts#SPECIALTY_PROGRAMME_TERMS` `ip_sorghum`; `markets-specialty.ts#settle_specialty_contract` | pass |
| Freight, shrink, moisture dockage, liens, collections | source-verified | `market-sale-paths.ts`; `crop-haul.ts`; `elevator.ts`; `finance` collection paths | pass |
| Caller cannot supply price | source-verified | `settledLotPriceCents` + `sell_spot` override guard | pass |
| `sell_spot` `scheduleHaul:true` matches `sell_product` redirect | source-verified | `markets-tool-sell-spot.ts`; `markets.ts#sell_product` | pass |
| Buyer standing/reputation moves price/terms | source-verified | `reputation.ts`; `market-sale-paths.ts` standing band | pass |
| Lower grade / wetter lot earns less | source-verified | `grade-discounts.ts#GRADE_DISCOUNTS`; `market-sale-paths.ts` moisture discount | pass |

## End-to-end trace

- **Tools**: `sell_spot`, `sell_product`, `get_market_standing`, `get_specialty_terms`,
  `sign_specialty_contract`, `file_specialty_document`, `settle_specialty_contract`.
- **Handler**: `tools/registry/markets-tool-sell-spot.ts`; `markets-specialty.ts`;
  `markets.ts#sell_product`.
- **Engine mutation**: `settledLotPriceCents` computes quote from persisted grade,
  moisture, buyer standing; `sellSpotLot` posts the ledger entry.
- **Scheduler/Night**: market report updates price indices; limit orders evaluate at
  Night close.
- **Persisted state**: lot removed from inventory; cash/receivables ledger.
- **Observation**: `get_market_standing`, `get_specialty_terms`, observation slices.
- **Ledger/NAV**: double-entry sale posting; NAV drop in inventory / cash rise.
- **Invariants**: `assertStateInvariants`; double-sale guard.

## Findings

- **F-02 (High)**: the prompt's expected outlets (co-op contract, `direct_csa`,
  `food_hub`) omit `sorghum` in `markets.json`, so a sorghum lot cannot use them. Only
  `spot_elevator` and the `ip_sorghum` specialty programme accept sorghum. Fix: add
  `sorghum` to the three channel `crop_ids` (and keep the 450¢/bu reference in the
  quote chain).
- **F-08 (Low)**: `DEFAULT_PRICE_PROFILES.sorghum.basePriceCents` is 500, not the
  catalog's 450¢/bu. Live runs override it from the catalog, but a no-catalog fallback
  prices sorghum at corn's level. Fix: set the fallback profile to 450.
