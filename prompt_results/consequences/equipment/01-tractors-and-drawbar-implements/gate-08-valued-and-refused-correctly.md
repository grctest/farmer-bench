# Gate 8 — Valued and refused correctly

Machine sale/auction/collateral and affected crop/storage outlets must consume the
same condition, contamination, safety and grade truth; no premium relabel or
weaker outlet bypass.

**Gate verdict: PASS for condition/age/hours valuation and lien refusal;
PARTIAL for contamination and deferred-upkeep value.**

## Valuation truth (source-verified)

| Outlet | Basis | Refusal / discount | Source |
|---|---|---|---|
| `sell_machine` | `machineSaleQuoteCents` = `realisticResaleValueCents` (condition once, hours/age depreciation, 25% used haircut), then 3% commission + transport | leased → `LEASED_MACHINE`; lien → `SALE_REQUIRES_LIEN_RELEASE`; bound to live order → `MACHINE_IN_USE` | [[src/farmbench/tools/registry/machinery.ts#machineryToolEntries]], [[src/farmbench/engine/lender.ts#lienSaleGuard]] |
| Auction | gross = book × condition × hours × age × seeded noise; reserve compared to gross | reserve failure → `not_sold`; relist fee 7,500c posted once | [[src/farmbench/engine/machinery.ts#auctionRealisedGrossCents]], [[src/farmbench/engine/machinery.ts#auctionHammerWithReserve]], [[src/farmbench/tools/registry/machinery-auction.ts]] |
| NAV | `resaleValueCents` per machine, book haircut 0.75 | leased machines worth 0 (`realisticResaleValueCents` returns 0) | [[src/farmbench/engine/scoring.ts#computeNav]] |
| Collateral | `lienSaleGuard` requires a recorded lien release | yes | [[src/farmbench/engine/lender.ts#lienSaleGuard]] |

The same `fullConditionValueCents` basis prices repair, resale, auction book and
NAV, so a repair cannot mint value by re-basing
([[src/farmbench/engine/machinery.ts#fullConditionValueCents]]).

## Gaps

- **F4:** contamination is not consumable by any outlet because it is never
  stamped; a contaminated-fuel machine would still auction at condition truth.
  This is a missing consequence, not a laundering path.
- **F6:** `assetDebtHaircutPct` is exported but no NAV/collateral path applies
  it, so deferred-upkeep neglect is not reflected in machinery value even though
  `lat.md` describes a haircut.
- **F1:** service raises condition before a sale, so the sale consumes the
  post-service condition. That is legitimate condition truth, but the service
  gain is underpriced, so the seller captures value the repair market would
  charge much more for.

## Evidence

Source-verified. Buyer-refusal behavior at seeds 1/2/3: **not re-probed**.
