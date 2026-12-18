# Stage 2 — Raw buckets (`collectRawSums`)

**Question:** do the summed buckets correspond to assets the agent can actually own (and are they
double-counted or omitted)?

**Status: PARTIAL.** The sum is one pass over genuinely owned assets and I found no double count, but
several buckets are not realizable at all, and one (water rights) is carried at a small fraction of
what the agent paid.

## What the design says

- `lat.md/scoring.md`: `computeDetailedNav` breaks the mark into `navAssetTotalCents` and
  `navLiabilityTotalCents`; optional audit buckets are enumerable but stay outside the sums because
  their value is already inside `structures` or `obligations`.
- `lat.md/enterprise-economics.md`: each enterprise has one engine valuation authority (honey grade,
  lot settlement, soil grading, ancillary income).
- `lat.md/marketing-channels.md`: sale paths price from engine state; a lot's booked value is only a
  cost basis, and the payable price is the **lower** of booked value and quote.

## What the code does

`src/farmbench/engine/scoring.ts#collectRawSums` builds `RawNavSums` from:

- `inventory` = Σ `inventory[].valueCents` + Σ `livestock[].feedReserveValueCents`;
- `machinery` = Σ `machinery.machines[].resaleValueCents`;
- `structures` = Σ `structureNavBasisCents` + `scoring-nav-helpers.ts#infrastructureAssetNavValueCents`
  + `#manureFacilityNavValueCents`;
- `livestock`, `apiary`, `growing`/`perennial` (`cropAssetValues` → `zoneCropValues` or
  `growingCropValueCents`/`perennialStandValueCents`), `land` (`landMarketValueCents`),
  `receivables`, `prepaidExpenses` (prepaid expenses + prepaid taxes), `coopEquity`,
  `automation` (`automationCapitalCents`), `sensors` (`sensorCapitalCents`), `waterRights`
  (`waterRightCapitalCents`), `margin` (`futuresMarginAssetCents`), `ecosystemCredits`,
  `environmentalQuality` (`environmentalQualityBreakdown().totalCents`), `certificationNavCents`,
  `weanedHeadPremium` (`totalWeanedHeadPremiumCents`), and the memo lines
  `landEnterprise`/`leaseRent`;
- liabilities: `termLoanDebt` (excluding land-mortgage loans), `debt` (`finance.debtCents` +
  `termLoanDebt`), `obligations` (`outstandingObligationsCents` + `complianceLiabilityNavCents`).

No double count found in the paths checked:

- feed reserve is moved out of an inventory lot into the herd by `engine/care.ts#creditCareReserves`
  (inventory credit, herd reserve debit), so it is not in both buckets;
- herd `valueCents` and `feedReserveValueCents` are distinct fields
  (`engine/livestock.ts#updateLivestock`, `state/herd-state.ts#HerdState`);
- `weanedPremiumCents` is stored beside `lot.valueCents`, not inside it
  (`tools/livestock/registry-livestock-followups.ts` merge path);
- a land mortgage appears once: it is excluded from `termLoanDebt` and counted in obligations
  (`parcel.mortgageBalanceCents`);
- `infrastructureAssetNavCents`, `manureFacilityNavCents` and `complianceLiabilityNavCents` are
  repeated as memo buckets but not added a second time to `total` (`scoring.ts#assembleNav`);
- `landEnterpriseReceivable` and `leaseRentLiability` are excluded from `total` and are memo only.

## What works

- Every bucket is fed from real owned state; the audit sub-buckets reconcile without double counting.
- `NAV_BUCKET_PRODUCERS` names a live writer for every optional bucket; I checked the large ones
  (`automationAssets`, `sensors`, `waterRights`, `margin`, `ecosystemCredits`, `certification`,
  `infrastructure`, `manure`, `compliance`, `weanedHeadPremium`).
- `NAV_BUCKET_BASES` labels every field, and `navBasisLabels` copies the labels into every reconciled
  breakdown.

## What is broken or missing for an AI agent

1. **Input inventory is priced by a haircut, not by its outlet** (`F4`). On seed 1 the opening lots
   are diesel (120,000), layer-ration (76,000), straw-bedding (12,000) and spare-parts (100,000); all
   four return `UNSELLABLE_CROP` from `markets.ts#spotQuoteForLot`. `trade_with_neighbour` can move
   catalog products at a standing-adjusted catalog price, but `spare-parts` is not a catalog product,
   and nothing derives the 0.85 factor from that neighbour price. Holding counts 308,000 and forced
   261,800 for the same lots.
2. **Water rights are carried at `acres × 1,000c` regardless of cost** (`F7`). `tools/registry/water.ts`
   charges `annual_limit_ml × 2,500 × years + max_flow_lpm × 100 × years + acres × 1,000` and debits
   `land`/credits cash; `scoring.ts#waterRightCapitalCents` carries only `acres ×
   WATER_RIGHT_RESIDUAL_CENTS_PER_ACRE` (1,000). A 40-acre, 100 ML, 500 LPM right costs 340,000 and
   carries 40,000 (28,000 forced). No tool sells a water right.
3. **Sensors, registered infrastructure and manure facilities have no sale outlet** (`F4`).
   `automation-assets.ts#sellAutomationAsset` realizes automation at exactly its NAV formula, but
   there is no sensor resale, no infrastructure sale/retire, and no manure-facility sale. Forced still
   marks them 0.5.
4. **`margin` counts posted margin, not position equity** (`F4`). `market-system.ts#futuresMarginAssetCents`
   is the `margin` ledger balance; open futures/options unrealized P&L is not in NAV. A forced
   liquidation would close the positions at the mark, realizing the P&L. The futures sibling audit
   documents the same gap.
5. **A paid MMP filing fee is carried as an obligation for five years** (`F12`).
   `tools/registry/compliance.ts` posts the fee to `professional_fees`/`cash` and stores `feeCents`
   with `recordsRetainedThroughYearIndex`; `scoring-nav-helpers.ts#complianceLiabilityNavValueCents`
   adds that same fee to `obligations`. Unless a real future cash outflow exists, this double-charges
   the agent.
6. **The weaned-head premium is an asset that is written off at sale** (`F13`).
   `scoring.ts#collectRawSums` adds `totalWeanedHeadPremiumCents`; `livestock-value.ts#livestockSaleBookValueEntries`
   treats the premium as inventory book value, while `registry-livestock-sales.ts#sellLivestockProduct`
   computes proceeds from the catalog quote only, so the premium becomes a loss.
7. **Coop equity is carried at 85% but the only exit forfeits 100%** (`F4`).
   `engine/coop.ts#coopEquityValueCents` applies `COOP_EQUITY_HAIRCUT_PCT` (0.15) for NAV;
   `coopDeparture` returns `retainedEquityCents: 0` and `leave_coop` uses it.

## How to fix

- For any bucket with no outlet, either set its forced factor to 0 (and say so) or add an outlet.
  Do not publish a positive liquidation mark for an asset no tool can sell.
- Carry water rights at their purchase basis (or a bounded market quote) and add a transfer/sale tool;
  if neither is wanted, post the purchase as an expense rather than a hidden asset.
- Do not add a paid MMP fee to obligations; if record-retention cost is intended, post a separate
  bounded cost.
- Pay the weaned premium at the weaned lot's sale, or stop counting it in NAV.
- Include unrealized futures/options P&L in the margin bucket (or carry the position equity).
- Reconcile co-op NAV with the departure payout (value at 0, or pay 85% on exit).

## Evidence

- source-verified: `scoring.ts#collectRawSums`, `#assembleNav`, `#waterRightCapitalCents`, `#sensorCapitalCents`, `#automationCapitalCents`, `market-system.ts#futuresMarginAssetCents`, `scoring-nav-helpers.ts#complianceLiabilityNavValueCents`, `livestock-value.ts#totalWeanedHeadPremiumCents`, `registry-livestock-sales.ts#sellLivestockProduct`, `coop.ts#coopEquityValueCents`, `#coopDeparture`.
- runtime-probed (seed 1): inventory 308,000 book / 261,800 forced and every opening lot `UNSELLABLE_CROP`; water rights 0 at opening; total holding 22,511,000 vs forced 17,592,600.
