# Findings and fixes — flower enterprise budget

Re-derived from commit `04d291f4c`.

## FBE-A — High [source-verified] — annual demand cap is enforced at one outlet only

- Where: `src/farmbench/engine/flower-enterprise.ts#settleFloristDemand` called only from `src/farmbench/tools/registry/diversification.ts#settle_florist_demand`; other flower outlets sell through `src/farmbench/engine/markets.ts#sellSpotLot`/channel capacity.
- Why: unlimited bunches can bypass the 120–480/year demand record, so the budget's headroom is not a market bound.
- Fix: one demand-consumption gate shared by every flower sale outlet, or rename the cap to the held-bunch channel and document it.
- Positive regression: selling past the cap at any outlet returns the same refusal.
- Negative regression: below-cap sales at each outlet still settle.

## FBE-B — High [source-verified] — budget is not year-scoped

- Where: `flower-enterprise.ts` `salePostings`, `cullLossPostings`, `labourLedgerPostings` filter memos but not posting year, while `flowerEnterpriseBudget` accepts `yearIndex`.
- Why: prior-season revenue and costs leak into the current margin; a second season can look profitable from old sales.
- Fix: filter postings by clock year (or persist per-year aggregates).
- Positive regression: year-2 revenue = year-2 sale postings only.
- Negative regression: a year-1 sale does not change year-2 margin.

## FBE-C — High [source-verified] — cooler cost pool double-counted across years and NAV

- Where: `flower-enterprise.ts#coolerPostings`/`#coolerCostCents` (all years, build + operating) → `#flowerCoolerAllocation` per year; the cooler is also an infrastructure NAV asset.
- Why: every year's budget re-expenses the full historical cooler cost, and the capital build is both expensed and capitalised.
- Fix: year-scope operating costs and depreciate the capital basis; do not expense the build in the annual margin.
- Positive regression: year 2's cooler line excludes the year-1 build.
- Negative regression: one posting cannot appear in two years' margins.

## FBE-D — High [source-verified] — seed/plug and fertility missing from the cost stack

- Where: `flower-enterprise.ts#flowerEnterpriseBudget` `costStack` has only labour, cooler, packing, cullLoss.
- Why: margin overstates profitability; the prompt's full cost stack is required.
- Fix: add seed/plug and fertility lines with ledger evidence (or rename the budget to a post-harvest margin and document the exclusion).
- Positive regression: seed and fertility postings reduce margin.
- Negative regression: caller zero-cost inputs remain ignored.

## Prompt notes

- FBE-03 (margin in observation) and FBE-06 (demand cap) are present in current source; FBE-05 (cooler in NAV once) is present. The dated "no flower enterprise" premise is stale and was not re-reported. FBE-02/FBE-04 remain the "helpers without a live caller / incomplete cost stack" caveat, partially confirmed by FBE-D.
