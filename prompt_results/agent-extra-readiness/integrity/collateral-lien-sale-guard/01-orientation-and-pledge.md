# Stages 1-2 - Orientation and pledge

Lens: does the agent see which assets are pledged and their lien status, and can it file documents so an asset becomes pledged collateral with no release?

## Stage 1 - Orientation

**What the agent can see.**

- `get_lender_status` (`src/farmbench/tools/registry/finance.ts:1379-1655`) publishes
  `defaultedLoanId`, `enforcementActive`, covenant breaches and the borrowing-base view.
- The observation lender slice (`src/farmbench/engine/observe.ts#lenderObservation`,
  `observe.ts:3276-...`) lists pledged collateral ids from
  `COLLATERAL_PLEDGE_PREFIX` markers, open breaches and default state.
- `lienSaleStatusForLot` (`engine/lender.ts:889-...`) returns `pledged`, `payoffReady`,
  `releaseRequired`, `saleBlocked`, `code` and the enabling tool for a consumed lot; the sale
  outlets use it or `lienSaleGuard` to badge/refuse.

**Verdict.** Works: pledge markers are surfaced as ids and a blocked lot names its enabling
tool (`pay_off_lien` or `release_lien`).

## Stage 2 - Pledge

**What the code does.** `pledge_collateral`
(`src/farmbench/tools/registry/finance-credit.ts:778-876`):

1. Requires `collateralId`.
2. Stored lots need a live warehouse receipt, else `INELIGIBLE_COLLATERAL` with
   `enablingTool: 'record_warehouse_receipt'`.
3. `resolveCollateralValueCents` must resolve the id, else `UNKNOWN_COLLATERAL`.
4. Appends `collateral_pledge:<id>` via `recordCollateralPledge`
   (`engine/lender.ts:641-...`) and records the value in funds.

**What can be pledged.** `resolveCollateralValueCents` (`lender.ts:710-743`) accepts a machine
(by `machineId`/`equipmentId`), a structure (by id) or a receipted inventory lot. It rejects
herds and parcels.

**Gap (CL-02).** The tool description says "Pledge grain, equipment or livestock collateral"
(`finance-credit.ts:781-783`), but livestock cannot resolve. Meanwhile the borrowing base
(`eligibleCollateralFromState`, `lender.ts:233-305`) includes tagged livestock value and owned
land equity, so those assets extend credit yet can never be pledged - the lender's security is
unenforceable for them.

**Release side.** `release_lien` (`finance-credit.ts:895-954`) requires a pledge and a posted
payoff; `pay_off_lien` (`:995-...)` posts a balanced operating-loan/cash entry and syncs debt.
So a pledged asset has a real, observable release path.
