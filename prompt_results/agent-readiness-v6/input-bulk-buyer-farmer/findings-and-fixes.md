# Findings and fixes — input bulk-buyer farmer

Current-source re-audit dated 2026-11-29. Fixes and regressions are proposed, not applied or executed. All gaps were re-verified against current source.

## Still open

| ID | Severity | Stage | Grounded finding (source-verified) | Current source / symbol | Proposed fix | Positive regression | Negative regression |
|---|---|---|---|---|---|---|---|
| IB-01 | High | 1, 5, 7 | `catalogSystemOptions` returns before creating `supplyShocks` for every ruleset except `realism_v1` (`systems.ts:87-101`); standard runs never see fuel/fertilizer price shocks, strikes or rationing, so buy-low timing has nothing to time. | `systems.ts#catalogSystemOptions#createStandardSystems`; `supply-shocks.ts#createSupplyShockSystem` | Create the shock system in standard behind a reviewed run-config knob and initialize the seam at run creation. | A standard seeded run with shock exposure shows a raised fuel quote and rationed delivery. | A neutral standard run shows unchanged quotes and no rationing notice. |
| IB-02 | High | 6, 7 | No per-lot per-day inventory carrying cost exists in any Night finance pass; holding a full shed is free except for the terminal forced-liquidation haircut. | `finance-system.ts#createFinanceSystem` (no carry pass); `scoring.ts#FORCED_LIQUIDATION_HAIRCUTS` | Add a bounded per-lot-per-day carry charge as a hash-ordered Night pass with golden review. | Holding a full shed accrues a published daily carry debit. | No inventory produces zero carry entries and unchanged NAV. |
| IB-03 | Medium | 4 | `chemical_dealer` and `fuel_terminal` supplier policies publish empty `bulk_discounts` (manifest lines 84, 104); only `coop_standard` has tiers, so bulk chemical and terminal fuel buys earn no discount. | `catalog/data/products/manifest.json#supplier_policies`; `input-market.ts#bulkDiscountCents` | Add published bulk tiers to those supplier policies with catalog/regression review. | A 1,000-unit chemical order earns the published tier. | A below-threshold order earns no discount. |
| IB-04 | Medium | 2, 3, 4 | `MACRO_COUPLING_BETAS` includes an energy coefficient, but neither `placeInputOrder` (`input-market.ts:709-713`) nor `dieselQuoteCentsPerL` (`machinery.ts:1178-1182`) passes `energyMovePct`; the helper defaults it to 0 and the doc states the energy leg has no on-farm ticker. | `input-market.ts#MACRO_COUPLING_BETAS#macroAdjustedUnitPriceCents#placeInputOrder`; `machinery.ts#dieselQuoteCentsPerL` | Add a priced energy index and pass `energyMovePct` at both callers, or remove the dead betas and correct the doc. | An energy move changes diesel/fertilizer quotes by the published beta. | A zero energy move leaves the commodity-only quote unchanged. |
| IB-05 | Medium | 6 | `input_delivery` is absent from `PAYABLE_SCHEDULED_KINDS` (`contractor_booking`, `lease_payment`, `coop_capital_call` only), so prepaid bulk buys never appear in `get_upcoming_obligations`. | `finance/obligations-night.ts#PAYABLE_SCHEDULED_KINDS#upcomingObligationItems` | Add optional post-delivery terms to the payable wall or document that bulk inputs are always prepaid. | A term-ordered input appears with a due day. | A prepaid-only order shows no payable item. |
| IB-06 | Low | 7 | No bulk-vs-just-in-time purchase-timing counterfactual or profitability floor is published; `V6_PERSONA_LENS_IDS` includes only `v6-fuel-tier-bulk-discount-farmer` (tiering, not timing), and the reference baseline is dated with seed 1 unprofitable. | `runner/scenario-library.ts#runLensCounterfactual#V6_PERSONA_LENS_IDS`; `docs/reference/scripted-year-baseline.json` (committed-artifact) | Publish a paired timing lens on a profitable seed with a reviewed floor. | Bulk timing shows a positive delta. | Overbuying shows non-positive delta and fails closed. |

Severity tally: High 2, Medium 3, Low 1. Total 6.

## Now fixed / resolved

None. All six prior v6 findings were re-verified and remain open in current source.
