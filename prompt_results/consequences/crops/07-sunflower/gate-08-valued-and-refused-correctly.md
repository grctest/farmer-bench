# Gate 8 - Valued and refused correctly

Verdict: **Partially functional.** Every ordinary outlet consumes the same pound truth at 25c/lb, but the specialty failed-lot path applies a per-bushel discount to a per-pound price and zeroes a sunflower lot.

Audit identity: seed 1, standard ruleset, 365-day horizon, full observability, herd livestock detail, baseline perturbation, standard difficulty, pragmatist stance. No runtime probe was run.

## Trace tuple

| Element | Evidence |
|---|---|
| Public tool/action and schema | `sell_spot`, `sell_direct`, `settle_specialty_contract`, `sell_product` (redirect for raw crop), `haul_load`/`settle_elevator` |
| Registration and availability predicate | `availableToolsForState`; raw crop lots are redirected from `sell_product` by `market-sale-redirect.ts#cropSaleRedirectFor` |
| Handler | `markets-tool-sell-spot.ts`, `markets-specialty.ts` (settle at line 811), `community.ts#sell_neighbour`, `logistics.ts#settle_elevator` |
| Engine mutation | lot quantity/value reduction; cash/crop-sales postings |
| Scheduler/Night caller | none (agent action) |
| Persisted state | lot removal/partial reduction; ledger |
| Observation/alert | quote tools (`quotes.ts`), quality readout |
| Recovery action | sell elsewhere, dry/aerate, sample |
| Buyer/disposal gate | `market-sale-paths.ts#settledLotPriceCents` -> `cropQualityRefusal`; `specialty-contracts.ts#specialtyIdentityGates`; `bushelOnlyLotBlock` |
| Ledger/NAV settlement | `sellSpotLot`; `postSpecialtySettlement` in `markets-specialty.ts` |
| Source symbols | `markets.ts#MARKET_PRICE_UNITS` (`sunflower: 'lb'`), `#marketPriceUnit`, `#spotQuoteForLot`, `#sellSpotLot`; `market-sale-paths.ts#settledLotPriceCents`, `#bushelOnlyLotBlock` (flower lots only); `specialty-contracts.ts#identityPreservedSettlementCents`, `#failedLotPriceCents`, `#FAILED_LOT_DISCOUNT_CENTS_PER_BU` 40, `#ipPremiumCents`, `#clampSpecialtyDiscountCents`, `MAX_SPECIALTY_DISCOUNT_CENTS_PER_BU` 40 |
| Evidence class | source-verified |

## Outlet consistency at the same truth (2,200 lb/ac, 25c/lb reference)

| Outlet | Quantity unit | Price unit | Result |
|---|---|---|---|
| `sell_spot` (elevator or other buyer) | lb | cents/lb from `unitPrice` | correct pounds x cents/lb |
| `sell_spot` elevator drying/shrink | lb -> lb/30 bu for the fee, converted back | per bu for the fee | correct (converted) |
| `sell_direct` (oil crush, CSA, food hub) | lb | cents/lb | correct |
| Neighbour trade (`sell_neighbour`) | lb | catalog base 25c/lb x standing | correct |
| `settle_specialty_contract` passed spec | lb | cents/lb + premium/30 per lb | correct premium conversion |
| `settle_specialty_contract` failed spec | lb | **cents/lb minus 40** | **zero payable** (F2) |
| `haul_load` / `settle_elevator` | refuses lb | - | not reachable |
| `sell_spot scheduleHaul` | lb booked as bu | 15c/"bu" | **30x handling fee** (F1) |

## Refusal integrity

- A caller grade label cannot upgrade a lot: `settledLotPriceCents` recomputes from lot-carried DON, germination, bruise, moisture and persisted refusal.
- `bushelOnlyLotBlock` refuses flower bunches, not pound oilseed, so a pound oilseed lot is not misread as a bunch.
- A damp lot above the 15% severe gate is sampled at sale (handling profile `elevator_severe_moisture_pct`), and the elevator sale path refuses above the severe gate with `ELEVATOR_REJECTED` and points at `manage_storage dry_batch` - which itself refuses pound lots, so the hinted recovery is unreachable (F5 compounds this).

## The failed-lot arithmetic

`identityPreservedSettlementCents({quantityBu: quantity, commodityPriceCentsPerBu: price, ...})` is called from `settle_specialty_contract` with `quantity` in pounds and `price` in cents per pound. On `passedSpec === false` the helper returns `round(quantity * failedLotPriceCents(price))`, i.e. `lb * max(0, cents/lb - 40)`. With a 25c/lb quote the result is exactly 0 - the whole lot is refused. The correct result is `lb * (cents/lb - 40/30)` (about $6.17/bu less than commodity, not $12/lb).
