# Stage 2 - Bunch revenue by grade

Evidence class: source-verified unless labelled otherwise. Runtime: not re-probed.

## Pricing sources

- `settledLotPriceCents` (`engine/market-sale-paths.ts`) is the canonical graded-lot price;
  `GRADE_DISCOUNTS` applies persisted grade haircuts; `lotQualityPricingInputs` carries the
  flower quality (grade, turgor, stem length, damage) into it.
- `buildSettlementTicket` (`engine/elevator.ts`) reconciles quantity/shrink/drying/net cents.
- Flower grades come from `flower-quality.ts#persistedFlowerSaleGrade`, with `cull` the
  failed grade.
- `marketPriceForLot` fails closed when the lot unit is not the crop's quote unit (`bunch`),
  so an oilseed per-lb or per-bu quote cannot price a bunch lot.

## Outlets

- `settle_florist_demand` prices each take from the lot's persisted grade via
  `settledLotPriceCents`, not from a caller price (caller `priceCents`/`price` are ignored
  and echoed).
- `sell_direct`, `sell_product` (finished flower goods) and `sell_spot` (where a flower lot is
  admitted) apply the persisted flower grade through the shared market-sale-path helpers.
- Caller price arguments are not authoritative at any of these outlets.

## Grade ordering

`cull` is excluded from florist settlement (`QUALITY_REFUSED`, enabling `sell_direct`), and
cull lots settle only through the cull/direct or paid-disposal channels. The grade
discount table orders the named grades; `cull` never earns the top band because it is
refused at the florist outlet and discounted at the others.

## Gap

Revenue in the enterprise budget is reconstructed from ledger memo suffixes
(`salePostings`), not from a structured crop id on the posting. A sale whose memo does not
end with `: <cropId>` (e.g. a neighbour or co-op sale) is omitted. See FBE-11.

## Evidence matrix

| Claim | Evidence | Class |
| --- | --- | --- |
| Graded settlement is the authority | `market-sale-paths.ts#settledLotPriceCents`; `markets.ts#sellSpotLot` | source-verified |
| Unit mismatch fails closed | `markets.ts#marketPriceForLot` | source-verified |
| Cull is refused at florist settlement | `flower-enterprise.ts#settleFloristDemand` | source-verified |
| Revenue is memo-derived | `flower-enterprise.ts#salePostings`, `#cropRevenueCents` | source-verified |

## Verdict

Partially functional: grade pricing is source-true at the outlets, but the budget's revenue
attribution is fragile.
