# Stage 3 - Pricing and settlement math

Evidence class: source-verified unless labelled otherwise. Runtime: not re-probed.

## The guard

`lienSaleGuard(applications, collateralId)` -> `lienSaleDecision` -> `pledgedSaleAllowed(
isCollateralPledged, hasLienRelease)`:

- unpledged or released: `{allowed:true}`;
- pledged without release: `{allowed:false, code:'SALE_REQUIRES_LIEN_RELEASE', reason:
  'lender is co-payee on pledged proceeds'}`, with `enablingTool` `release_lien` when a payoff
  exists, else `pay_off_lien`.

`lienSaleStatusForLot` exposes the same decision as `pledged`, `payoffReady`,
`releaseRequired`, `saleBlocked`, `code` and `enablingTool`, so badge and refusal cannot
disagree. `fishLienSaleGuard` derives the ids from the sold fish lots, ignoring the caller's
lot id.

## Enumerated call sites (grep of `lienSaleGuard|fishLienSaleGuard|lienSaleStatusForLot`)

Guarded: `engine/market-system.ts` (limit fill), `engine/marketing-contracts.ts` (forward
delivery), `engine/perennial-blocks.ts` (x2), `tools/registry/diversification.ts`,
`tools/registry/leases.ts`, `tools/registry/logistics.ts` (`settle_elevator`),
`tools/registry/machinery-auction.ts` (x2), `tools/registry/machinery.ts`,
`tools/registry/manure.ts`, `tools/registry/market-channels.ts` (x4: `sell_direct` product
lots and settlement lots), `tools/registry/markets-specialty.ts`,
`tools/registry/markets-tool-sell-spot.ts` (`sell_spot`), `tools/registry/markets.ts` (x3:
finished-good outlet, `sell_forage`, `sell_product` honey), `tools/registry/structures.ts`,
`tools/registry/crop-animal-expansion.ts` (`fishLienSaleGuard`).

That is 16 distinct tool/engine sites plus the shared helper - consistent with the prompt's
"17 guarded sale outlets" claim. It is not exhaustive of every consuming outlet:

Unguarded consumers of the single sale primitive `sellSpotLot` (or equivalent inventory
consumption):
- `tools/registry/community.ts` `deliver_to_coop` (~726);
- `tools/registry/community.ts` `trade_with_neighbour` (~1096);
- `tools/registry/advanced-systems.ts` `settle_negotiated_sale` (~732);
- `tools/registry/community.ts` `donate` (inventory decremented directly, ~1470);
- `engine/lease-engine.ts` crop-share Night settlement (~1333).

`lat.md/finance.md` states that "Spot, elevator, direct, livestock-product, donation and
forced-sale disposal paths ask the query"; the donation claim is false for the current
`donate` handler. See LIEN-05.

## Pricing of collateral value

`resolveCollateralValueCents` uses the asset's recorded resale value for machines/structures
and the collateral-outlet decision for receipted lots; `eligibleCollateralFromState` sums
receipted grain, livestock with an animal tag, prepaid inputs, insured growing crop and owned
land equity; `collateralAdvanceCents` applies the advance rate. All integer cents, bounded
non-negative.

## Pledge/release math

- Pledge: `recordCollateralPledge` is idempotent; `deriveCollateralFunds` values only active
  pledges; headroom = min(pledged headroom, pledged value).
- Payoff: pays `accountBalanceCents(ledger,'operating_loan')` principal; `syncDebt`
  reconciles `finance.debtCents`.
- Release: throws if unpledged or unpaid; the tool maps that to `NOT_PLEDGED` /
  `PAYOFF_REQUIRED`.
- Guarantee: `guaranteePricingCents` = guaranteed portion x 150 bps and rate discount
  proportional to coverage, with bounded inputs.

## Schema parity

The canonical finance alias table (`input-schema-fallbacks.ts#CROSS_CUTTING_HANDLER_ARG_KEYS`)
admits `loanId`/`loan_id`, `rating`, `primePct`, `guaranteePct`, `downPaymentPct`, `consent`
and `salesClosingDay`/`acreageReportDay`/`premiumDueDay` for the tools that read them
(`request_credit`, `file_lender_package`, `enroll_insurance`, `borrow_operating_line`,
`refinance_loan`). The JSON-generated common vocabulary flattens the same keys into most
tools, so `record_warehouse_receipt` can pass `lot_id`/`lotId`.

## Evidence matrix

| Claim | Evidence | Class |
| --- | --- | --- |
| One shared guard decision | `lender.ts#lienSaleDecision` | source-verified |
| 16+ guarded sites | grep enumeration above | source-verified |
| 5 consuming outlets bypass | `sellSpotLot` callers with no guard | source-verified |
| Alias schema keys present | `input-schema-fallbacks.ts` 134-192, 1216-1250 | source-verified |

## Verdict

Partially functional: the guard math is correct and single-sourced, but it is not enforced at
every consuming outlet (LIEN-05).
