# Gate 8 - Valued and refused correctly

Verdict: **Partially functional.** Outlets consume the same canola lot truth at 1,050c/bu, but a signed specialty contract does not count as buyer coverage at harvest (K1) and the oilseed storage/drying bands under-price damp seed (K2, K4).

Audit identity: seed 1, standard ruleset, 365-day horizon, full observability,
herd livestock detail, baseline perturbation, standard difficulty, pragmatist
stance. No runtime probe was run.

## Trace tuple

| Element | Evidence |
|---|---|
| Public tool/action and schema | `sell_spot`, `sell_direct`, `settle_specialty_contract`, `haul_load`/`settle_elevator`, `deliver_to_coop`, `sell_product` redirect |
| Registration and availability predicate | `availableToolsForState`; raw crop redirect by `cropSaleRedirectFor` |
| Handler | `markets-tool-sell-spot.ts`; `markets-specialty.ts`; `community.ts#deliver_to_coop`; `logistics.ts#settle_elevator` |
| Engine mutation | lot decrement; cash/crop-sales posting |
| Scheduler/Night caller | none |
| Persisted state | lot removal; ledger |
| Observation/alert | quote tools |
| Recovery action | sample, dry, sell elsewhere |
| Buyer/disposal gate | `settledLotPriceCents` / `cropQualityRefusal`; `specialtyIdentityGates` |
| Ledger/NAV settlement | `sellSpotLot`; `postSpecialtySettlement` |
| Source symbols | `markets.ts#spotQuoteForLot`, `#sellSpotLot`; `market-sale-paths.ts#settledLotPriceCents`; `specialty-contracts.ts#identityPreservedSettlementCents`, `#ipPremiumCents`, `#contaminationDowngrade`; `timing-curves.ts#CONTRACT_DISCOUNTED_CROPS` (canola), `#contractSaleMode`, `#CONTRACT_FALLBACK_FACTOR` 0.8; `crop-completion.ts#hasOpenContractForCrop` |
| Evidence class | source-verified |

## Outlet consistency

| Outlet | Truth consumed | Result |
|---|---|---|
| `sell_spot` | lot grade/moisture, engine quote | correct per bu |
| `sell_direct` | same | correct |
| `settle_elevator` | grade, moisture, shrink, drying | correct |
| `deliver_to_coop` | grade, moisture, shrink | correct |
| `settle_specialty_contract` conforming | persisted gates, premium | correct per bu |
| `settle_specialty_contract` failed (canola division `feed`) | `failedLotPriceCents` per bu | correct for bu |
| Harvest without any open **forward** contract | `contractSettlementMode` -> `spot_fallback` 0.8 | applies even if a specialty contract is signed (K1) |

No caller label was found that upgrades a sample or downgraded canola lot at the quote layer; the canola-oil feed diversion posts the failed-lot price from state, not a caller price.
