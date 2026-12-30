# 02 — Raw buckets: does `collectRawSums` sum assets the agent can own?

## Contract (lat.md)

`lat.md/scoring.md` lists the NAV buckets published by the single fold and
declares that optional audit buckets are not double-counted. `lat.md/scoring.md`
also records that `NAV_BUCKET_BASES` labels each bucket `basis`, `resale` or
`par`.

## What the code actually does

`collectRawSums` (`src/farmbench/engine/scoring.ts:847`) produces the raw sums
for the single assembly (`assembleNav`, scoring.ts:984), consumed by
`computeNav` (1141), `forcedLiquidationBreakdown` (~1487),
`forcedLiquidationNav` (1358) and `scoreFarmRun` (1408).

Bucket sources:
- `cash` — `state.finance.cashCents`
- `inventory` — sum of `lot.valueCents` + livestock `feedReserveValueCents` −
  `refusedLotNavHaircutCents`
- `machinery` — sum of `machine.resaleValueCents`
- `structures` — sum of `structureNavBasisCents` + unlinked infrastructure
  assets + manure facilities + field tile
- `livestock` — sum of `herd.valueCents`
- `weanedHeadPremium` — `totalWeanedHeadPremiumCents` (separate bucket, not
  already inside `herd.valueCents`)
- `apiary`, `land`, `receivables` (incl. export receivable), `prepaidExpenses`,
  `coopEquity`, `automation`, `sensors`, `waterRights`, `margin` (futures +
  mark-to-market), `ecosystemCredits`, `environmentalQuality`, `landEnterprise`,
  `leaseRent`, `termLoanDebt`, `debt`, `obligations`.

Audit-only sub-buckets (`infrastructureAssetNavCents`, `manureFacilityNavCents`,
`complianceLiabilityNavCents`, `landEnterpriseReceivable`, `leaseRentLiability`)
are reported on the breakdown but excluded from `total` so they are not counted
twice — `assembleNav` at scoring.ts:1074–1140 and `navAssetTotalCents`
(1495) implement this.

All these buckets correspond to assets the agent can own (cash, inventory lots,
machines, structures, herds, or the 100%-owned apiary, land and equity claims).
There is no phantom bucket in the raw sums.

## Evidence class

`source-verified` (full caller chain `collectRawSums` → `assembleNav` →
`computeNav`/`forcedLiquidationBreakdown`/`scoreFarmRun`) and
`runtime-probed` (seed 1: `get_nav_breakdown` returns `balanced: true`,
difference 0, with all listed components present).

## Caveat — book value is not realizable value

The bucket values are book/cost marks. `settledLotPriceCents`
(`src/farmbench/engine/market-sale-paths.ts:645`) caps a normal crop's payable
price at `min(settledValueCentsPerUnit, gradeAdjustedMarketPriceCents)`
(line ~886). Therefore an inventory bucket can overstate or understate the
cash a sale will realize. In the seed-1 probe a 100 bu corn lot booked at
50,000c settled for 45,885c (see [03-growing-and-perennial.md](03-growing-and-perennial.md)).

## Status

- Evidence class: `source-verified` + `runtime-probed`
- No missing/phantom raw bucket found.
- **Finding (HIGH, shared with stage 05):** the bucket totals are book marks,
  not what sales realize; `collectRawSums` has no link to the sale quote.
