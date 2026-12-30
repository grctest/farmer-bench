# 10. Sale economics by quality grade

## Scope

1,050¢/bu spot reference, `spot_elevator`, `coop_contract`, `direct_csa`, `food_hub`, specialty oil programme, `specialtyCropEconomicsBand`, `settledLotPriceCents`, `buildSettlementTicket`, freight/shrink/moisture dockage, buyer standing, caller-price rejection, `sell_spot` `scheduleHaul:true`, and `sell_product` redirect.

## Run identity

Seed `1`, ruleset `standard`, 40-acre `F-001`, 365 days. Source-verified only.

## Evidence matrix

| Gate | Public tool / action | Registration / availability | Handler → engine | Persisted state / observation | Settlement | Evidence |
|---|---|---|---|---|---|---|
| Spot price | `sell_spot` | phase `E` | `markets-tool-sell-spot.ts` → `settledLotPriceCents`; catalog 1,050 | lot value/grade; buyer quote | `postLedgerEntry` cash, ticket | source-verified |
| Channels | `sell_direct` / `sell_spot` / `sign_marketing_contract` | sales tools | `markets.json` channels accept `canola` (`spot_elevator`, `coop_contract`, `direct_csa`, `food_hub`); `direct_local` rejects | `market.channels` state | cash/receivable | source-verified |
| Specialty oil | `settle_specialty_contract` | `M/A/E` | `specialty-contracts.ts#specialtyIdentityGates('canola_oil', …)` with persisted doc/cleanout/off-type/SKU; `settledLotPriceCents` | `lot.specialtyIdentity`; `programmeId:'canola_oil'`; +120¢/bu | premium or failed-lot price | source-verified |
| Grade price | `settledLotPriceCents` | every outlet | grade table `elevator.ts#gradeDiscountTableCents`; mycotoxin/quality caps; caller price ignored | lot grade/moisture/value | cash | source-verified |
| Moisture/shrink | `settle_elevator`/`sell_spot` | `E` | `buildSettlementTicket` + `elevatorScaleShrink` + drying fee (canola 10% gate, 13% severe) | ticket lines; `moisturePct` | cash | source-verified |
| Freight / haul | `haul_load` / `scheduleHaul:true` | `E` | `scheduleHaulBooking`; elevator handling cents | haul receipt lot; `elevator` structure | ledger | source-verified |
| Buyer standing | quote / sale | engine | `buyer-standing.ts#getBuyerStanding` / `reputationTermsMultiplier` applied once in quote | `state.reputation` | price/terms | source-verified |
| Caller price | sale args | boundary | `settledLotPriceCents` uses engine quote; caller price in `ignoredArgs` | refusal/ignored | no caller cash | source-verified |
| Product redirect | `sell_product` | `E` | `market-sale-redirect.ts#cropSaleRedirectFor('canola')` → `['sell_spot','settle_elevator']` for `bu` | redirect payload | n/a | source-verified |
| Economics band | `get_crop_guide` | observation | `crop-quality.ts#specialtyCropEconomicsBand` (canola yield 0.16, cost 0.11 spread) | advisory | none (explicitly not a quote) | source-verified |

## Trace

`settledLotPriceCents` is the single price authority for every outlet: it reads the lot's persisted grade/moisture/test weight/bruise/identity, caps the grade from state, applies the engine quote and buyer standing, and ignores caller price keys. `sell_spot` with `scheduleHaul:true` books a haul and returns `DELIVERY_SCHEDULED`; a lot not delivered otherwise returns `DELIVERY_REQUIRED`. Channel capability is enforced by `markets.json` (a channel that omits canola refuses it). The `canola_oil` programme pays a 120¢/bu premium only when persisted identity gates pass; a forged caller label cannot substitute. The quote is 1,050¢/bu from the catalog and the `settledLotPriceCents` waterfall reduces it for lower grade/wetness, not inflates it.

## Findings

- CAN-A08 (Low): `canola` is not in `CONTRACT_DISCOUNTED_CROPS`, so no 0.8 unsigned fallback is published for canola.
- CAN-A07 (Low): catalog-less fallback price is 1,800¢/bu.
- CAN-A01 (High): a lower grade from disease cannot occur for canola because the disease path is absent.

## Verdict

**Partially functional.** The price authority, channels, specialty gates and settlement tickets are source-wired; the contract-fallback and fallback-price drift remain. No runtime probe.
