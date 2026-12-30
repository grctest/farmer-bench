# Stage 10 — Sale economics by quality grade

## Verdict: Partially functional (source-verified)

The `sell_spot`/elevator path prices 25¢/lb from persisted lot truth, cannot
use a caller price, and applies shrink, drying, grade and counterparty bands
on the correct 30 lb/bu oilseed basis. `sell_product` redirects to the right
outlets. Two sale-level defects break parity: the 15% severe-moisture gate
is bushel-only, so direct and specialty outlets accept wet lb sunflower lots
(F-02), and the specialty oil premium's 40% oil / 2% FFA threshold has no
gate (F-01). `settle_elevator` is unreachable for lb lots and mis-scales its
per-bushel drying fee if reached (F-04).

## Evidence matrix

| Gate | Public surface | Handler / engine mutation | Night/tick caller | Persisted truth | Observation / alert | Settlement / scoring | Source symbol | Class |
|---|---|---|---|---|---|---|---|---|
| 25¢/lb quote | `sell_spot`, `get_crop_guide` | `marketPriceUnit('sunflower') = 'lb'`, profile 25 | evening close | `market` close | `spotQuoteCentsPerUnit` | `settledLotPriceCents` | `engine/markets.ts#marketPriceUnit`, `engine/markets.ts#DEFAULT_PRICE_PROFILES` | source-verified |
| Lot settlement | `sell_spot` | `settledLotPriceCents` (lot value cap, grade haircut) | sale | lot `valueCentsPerUnit` | `spotQuote` | cash ledger | `engine/market-sale-paths.ts#settledLotPriceCents` | source-verified |
| Scale ticket | `settle_elevator` | `buildSettlementTicket` (`unit` echoed, no conversion) | sale | — | ticket lines | gross − deductions = net | `engine/elevator.ts#buildSettlementTicket` | source-verified |
| Oilseed shrink/drying | `sell_spot` | `quantityBu = quantity/30`, wet settlement, converted back to lb | sale | `paidQuantity` lb | `dryingFeeCents`, `scaleShrinkPct` | `sellSpotLot` revenue | `tools/registry/markets-tool-sell-spot.ts` | source-verified |
| Severe moisture gate | `sell_spot` | `elevatorMoistureDisposition` reject >15%; `ELEVATOR_REJECTED` | sale | lot moisture | enabling `manage_storage` | refuses | `tools/registry/markets-tool-sell-spot.ts` | source-verified |
| Shared sale gate | `sell_direct`, `sell_specialty`, `settle_elevator` | `assertLotSaleable` returns null when `unit !== 'bu'` | sale | — | — | **gate skipped** | `engine/elevator.ts#assertLotSaleable` | source-verified |
| Channels | `sell_direct`, `sell_spot`, `sign_specialty_contract` | `markets.json` crop sets; all list `sunflower` with `lb` unit | — | channel counters | — | outlet price | `catalog/data/markets/markets.json` | source-verified |
| Specialty programme | `sell_specialty`/`sign_specialty_contract` | `sunflower_oil`; 120¢/bu premium ÷ 30 = 4¢/lb | sale | `specialtyIdentity` | `get_specialty_terms` | `ipSettlementCents` | `engine/specialty-contracts.ts#SPECIALTY_PROGRAMME_TERMS` | source-verified |
| Oil/FFA threshold | `file_specialty_document` | prose only; no `oilPct`/`ffaPct` gate | — | document label | — | **premium paid without spec** | `engine/specialty-contracts.ts#specialtyIdentityGates` | source-verified |
| Caller price guard | `sell_spot`, `sell_direct` | caller price echoed in `ignoredArgs`; engine quote used | sale | — | `ignoredArgs` | cash from engine quote | `engine/market-sale-paths.ts#settledLotPriceCents` | source-verified |
| Buyer standing | `get_reputation` | `counterpartyScore` applied once via `reputationPriceMultiplier` | sale | standing | — | price | `engine/market-sale-paths.ts#settledLotPriceCents` | source-verified |
| `sell_spot` scheduleHaul | `sell_spot` | `scheduleHaulBooking` then `DELIVERY_SCHEDULED` | sale | delivery booking | — | delivery | `tools/registry/markets-tool-sell-spot.ts` | source-verified |
| `sell_product` redirect | `sell_product` | `cropSaleRedirectFor` → sell_spot/sell_direct | sale | — | redirect | — | `tools/registry/market-sale-redirect.ts#cropSaleRedirectFor` | source-verified |
| Specialty economics band | `get_crop_guide` | `specialtyCropEconomicsBand` sunflower spread 0.17 / 0.12 | — | — | band | — | `engine/crop-quality.ts#specialtyCropEconomicsBand` | source-verified |

## End-to-end trace

- **Exposure.** `sell_spot` (`markets`, phase `E`) and `sell_direct`
  (`markets`, `M/A/E`) are the two sale routes for sunflower; both accept the
  lot and the crop. `sell_direct` uses the catalog channel definitions for
  `spot_elevator`, `coop_contract`, `direct_local`, `direct_csa`, `food_hub`
  and `oil_crush`, all of which publish `unit_by_crop: { sunflower: 'lb' }`.
  `sell_product` redirects an oilseed lb lot to the weight-unit outlets.
- **Price authority.** `sell_spot` builds the quote from `marketPrice` (25¢/lb
  for sunflower), the lot's persisted value, grade discount, moisture /
  mycotoxin grade cap, buyer standing and delivery-miss penalty through
  `settledLotPriceCents`. A caller price is ignored (echoed in `ignoredArgs`)
  and the engine quote caps any lot-value claim.
- **Bushel equivalence.** On `sell_spot`, the oilseed lot is converted to a
  bushel equivalent only for drying/shrink math:
  `quantityBu = quantity / oilseedLbPerBu` (30 lb/bu), the catalog
  per-bushel fee/shrink is applied, and `paidQuantity` is converted back to
  pounds. The grade-adjusted price remains per pound. A 2,200 lb/ac lot at
  25¢/lb therefore settles as pounds × cents — no bushel conversion on the
  cash price.
- **Scale ticket.** `buildSettlementTicket` accepts the `unit` label and
  multiplies `quantityBu × priceCentsPerBu` without converting, so a
  sunflower ticket is `quantity(lb) × 25c/lb`; the `unit: 'lb'` echo prevents
  a hidden bushel reading. `gradeDiscountFromPriceCents` and
  `documentedMoistureShrink` print line items.
- **Specialty.** A signed `sunflower_oil` contract requires the five
  documents; `settle_specialty` derives identity from persisted field/lot
  evidence (`specialtyIdentity`) and pays `120¢/bu ÷ 30 = 4¢/lb` on top of
  the commodity price when `usesPersistedGates` is true. `contractKind` and
  caller `grade` labels are ignored.
- **Parity gaps.** `assertLotSaleable` pre-checks `unit === 'bu'`; an
  `lb`-unit sunflower lot returns `null`, so `sell_direct` (via
  `market-channels.ts`), `sell_specialty` (`markets-specialty.ts`) and
  `settle_elevator` (`logistics.ts`) never apply the 15% severe-moisture gate
  nor any shrink/drying. Only `sell_spot` implements the full oilseed moisture
  model. `settle_elevator` is unreachable for lb lots because `haul_load`
  refuses them, and its drying fee is computed with pounds against a
  per-bushel rate.
- **Oil spec.** `sunflower_oil` declares `oil_spec` in its document list and
  says oil <40% / FFA >2% forfeits the premium, but `specialtyIdentityGates`
  contains no `oil_spec` numeric gate and `file_specialty_document` accepts
  the document label alone. A caller can therefore claim the premium without
  a lab result.

## Findings (this stage)

- F-02 (High): shared severe-moisture gate skips non-`bu` sunflower lots.
- F-01 (High): oil/FFA specialty thresholds are not enforced.
- F-04 (Medium): `settle_elevator` drying fee is per-bushel applied to pounds.
- F-09 (Low): `sunflower_oil` lacks `allowedCropIds`.

## Stage conclusion

The main spot-sale price path and units are correct. The outlet-parity gaps
mean a wet sunflower lot earns full direct/specialty cash, and the specialty
oil premium can be claimed without the advertised oil/FFA test.

