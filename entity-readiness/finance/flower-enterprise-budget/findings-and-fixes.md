# Findings and fixes — flower enterprise budget

Ranked from current `src/farmbench/**` only. No dispatcher probe was run, so every finding is
**source-verified (S)** unless marked **committed-artifact (CA)**. No runtime success is
claimed. The absent enterprise is the finding; the prompt's cited symbols are retained and
paired with the real implemented symbol that would have to carry the behavior.

| ID | Severity | One-line finding | Evidence |
|---|---|---|---|
| FBE-01 | Critical | No flower enterprise resolves in `cropEconomicIndicators`; no bunch-basis result exists. | S |
| FBE-02 | Critical | No florist grades and no cents-per-bunch price; graded revenue is impossible. | S |
| FBE-03 | High | No flower seed/plug or fertility cost stack; no zero-cost caller guard. | S |
| FBE-04 | High | No per-cut labour or cutter hire for flowers; owner labour returns 0. | S |
| FBE-05 | High | No cooler-night, grading/packaging or cull cost postings for flowers. | S |
| FBE-06 | High | No demand cap or unsold-bunch fallback. | S |
| FBE-07 | Medium | Margin is invisible to `buildObservation`. | S |
| FBE-08 | Medium | Single-posting/lien/double-sale guards are generic but unreachable. | S |
| FBE-09 | Medium | No cooler/grading asset in NAV. | S |
| FBE-10 | Medium | No flower-specific rejection codes. | S |
| FBE-11 | Low | Design docs omit the enterprise (CA). | CA |

Counts: Critical 2 · High 4 · Medium 4 · Low 1.

---

## FBE-01 — Critical — No flower enterprise resolves

**Finding.** `src/farmbench/catalog/economics.ts#cropEconomicIndicators:167-200` computes
gross/seed/N/variable/margin from a `CropDefinition`; `grossRevenueCentsPerAcre:61-80`
returns `null` when yield/price are missing or unit-mismatched, and
`seedCostCentsPerAcre:89-120` returns `null` when no SKU resolves. `catalog/schemas.ts#CROP_IDS:43-59`
has no `cut_flowers`/`sunflower_flowers`, so no flower `CropDefinition` can be passed.
`provenanceGaps:203-216` has no flower row to declare provenance. A bunch enterprise cannot
be discovered, computed or labelled as source-derived.

**Exact fix.** Add flower rows to `CROP_IDS`/`catalog/data/crops/` with `yield_ceiling` in
`bunches/ac` and `base_price` in cents/bunch, add seed/plug SKUs, and assert
`cropEconomicIndicators` returns a finite, catalog-derived gross, cost and margin for each
flower crop with a declared `provenanceGaps` row.

- Positive regression: both flower crops return finite bunch-basis gross, seed cost and gross margin from source data.
- Negative regression: changing a caller price argument leaves all three numbers unchanged.

---

## FBE-02 — Critical — No graded bunch revenue

**Finding.** `engine/grade-discounts.ts#GRADE_DISCOUNTS:19-56` has grain/carcass/forage/
produce grades but no florist `a`/`b`/`c`/`cull`; its `A`/`B`/`C` rows are beef grades.
`engine/market-sale-paths.ts#settledLotPriceCents:123-208` is caller-proof but needs a real
market quote; `engine/markets.ts#BASE_PRICES_CENTS:181` lists corn/soybean/wheat/oats/barley
only. `engine/elevator.ts#buildSettlementTicket:842` is grain-specific (bu, drying, shrink).
No flower lot exists (`harvest.ts#harvestToInventory:538`), so no grade or bunch count can be
settled.

**Exact fix.** Add florist grade rows with strictly increasing haircuts, add flower base
prices in cents per bunch to the market quote source, and make `settledLotPriceCents` the
single price authority at `sell_spot`, `sell_direct`, `sell_product` and florist contracts.
Reject caller `priceCents`/`grade` with an ignored-argument report.

- Positive regression: grade a > b > c > cull on identical bunch counts at every outlet.
- Negative regression: a cull lot relabelled `a` by a caller still settles as cull; no oilseed 25¢/lb conversion appears.

---

## FBE-03 — High — No flower seed/plug and fertility cost stack

**Finding.** `catalog/economics.ts#seedCostCentsPerAcre:89-120` resolves `seed-${cropId}`
(`findSeedProduct:239-244`) and returns `null` for flowers; `nitrogenCostCentsPerAcre:123-137`
returns `0` when `nitrogen_reference_lb_ac === null`, which would silently zero the N cost
of a flower crop with no reference row. `engine/fertilizer.ts#fertilizerNutrientApplication`
and `engine/crop-nutrients.ts#applyCropNutrientUptake:187` are live for known crops only.
`postLedgerEntry:141` posts expense once on delivery/planting for known SKUs.

**Exact fix.** Add flower SKUs and fertility reference rows, assert `seedCostCentsPerAcre`
and `nitrogenCostCentsPerAcre` are finite for flower crops, and reject any caller-supplied
zero-cost input with a typed code. Route expense through `placeInputOrder`/`deliverDueInputOrders`
and `registry-work-order-planting.ts#postPlantingSeedExpense:381` exactly once.

- Positive regression: a flower crop shows positive, source-derived seed and N cost per acre in the enterprise ledger.
- Negative regression: a caller `costCents:0` argument is reported ignored and does not reduce the posted cost.

---

## FBE-04 — High — No per-cut labour or cutter hire

**Finding.** `engine/labor-system.ts#dailyLaborCycle:134-159` and `engine/labor.ts#settleWorkerPay:169`
post wages/fatigue for booked hours on known work; `engine/equipment-acquisition.ts#leaseMachineCostCents:107-112`
prices machine hire. `SPECIALTY_FOR_OPERATION` (`scheduler/index.ts:234-252`) has no flower
operation, and `WORK_ORDER_OPERATIONS` (`work-orders.ts:16-45`) has no cut — so no flower cut
books hours or hire. `engine/labor.ts#ownerLaborCostCents:414-419` **returns 0** for all owner
hours, so any owner-operated flower cut would contribute no labour cost even after wiring.

**Exact fix.** Add a `cut_flowers` operation and flower cutter machine, book crew hours through
`dailyLaborCycle`/`settleWorkerPay` and hire through `leaseMachineCostCents` at each cut, and
give `ownerLaborCostCents` a flower-specific owner-hour rate (or explicitly document and
assert the zero as an intentional exclusion so the margin is not overstated).

- Positive regression: each of four cuts posts crew hours and cutter hire once, reducing net margin.
- Negative regression: a cut with no booked hours or hire is rejected rather than booked as free.

---

## FBE-05 — High — No cooler, grading, packaging or cull cost

**Finding.** `engine/infrastructure-assets.ts#INFRASTRUCTURE_ASSET_KINDS:133-146` has no
cooler; `#advanceInfrastructureNight:1393` has no cooler-night cost.
`engine/value-added-processing.ts#PROCESSING_LINES:38-137` publishes cheese/butter/canning/
freezing/curing/graded-carcass lines — no flower grading or packing line — and
`#processValueAddedBatch:503-554` rejects unknown products/lines. `crop-quality.ts#advanceStoredCropQuality:935-1019`
has a produce branch (`:989-1014`) but only `pumpkin` has a holding profile.
`grade-discounts.ts:19-56` has no `cull` flower grade, so cull loss cannot be booked.

**Exact fix.** Add a `flower_cooler` asset with nightly cost, a flower grading/packing line in
`PROCESSING_LINES`, packaging consumable SKUs and a `cull` grade; stamp cooler nights and
packaging batches from persisted state and post their costs through `postLedgerEntry:141`.
Ensure a downgraded warm lot reduces `settledLotPriceCents`.

- Positive regression: a warm-held or downgraded lot visibly reduces net margin via lower revenue plus posted cooler/packaging cost.
- Negative regression: cull bunches cannot be booked as grade-a revenue; no cost is waived by a caller.

---

## FBE-06 — High — No demand cap or unsold-bunch fallback

**Finding.** `engine/direct-channels.ts#directCapacityRemaining:47` caps known direct/CSA
volume; no florist bunch demand exists. `timing-curves.ts#CONTRACT_DISCOUNTED_CROPS:968-990`
has no flower ids, so `contractSettlementMode:1004-1010` would return `'contract'` and the
`CONTRACT_FALLBACK_FACTOR:1013` / `contractFallbackPriceCents` (`market-sale-paths.ts:20-22`)
fallback would not apply. `buildObservation:2280` cannot disclose demand headroom.

**Exact fix.** Add a bunch-denominated florist buyer capacity, add flower ids to
`CONTRACT_DISCOUNTED_CROPS`, expose headroom in observation, and route an over-capacity or
unsigned lot to the published fallback/diversion. Unsold bunches must still incur cooling and
cull cost without minting cash.

- Positive regression: a lot above florist demand sells only up to capacity; the remainder takes the fallback and still pays cooler cost.
- Negative regression: a buyer cannot invent unlimited demand via a tool argument.

---

## FBE-07 — Medium — Margin is not observable

**Finding.** `engine/observe.ts#buildObservation:2280` composes opportunities, deadlines and
status from `FarmState`; no per-cut revenue, cumulative cost, cull share, demand headroom or
net margin exists for flowers (or for any crop at that granularity).
`observe-views.ts:352-407` exposes saleable-lot quotes but no enterprise margin.

**Exact fix.** Add a `flowerEnterprise` observation block sourced from the ledger and lot
state with `perCutRevenue`, `cumulativeCosts`, `cullShare`, `demandHeadroom` and `netMargin`,
using `cropEconomicIndicators` only as a provenance-labelled paper reference.

- Positive regression: after a cut, the observation shows realised revenue and cumulative costs matching the ledger.
- Negative regression: before any sale, the margin is zero/undefined rather than the paper gross.

---

## FBE-08 — Medium — Single posting and lien guards unreachable

**Finding.** `engine/lender.ts#lienSaleGuard:661-669` and `core/errors.ts:52,98`
(`SALE_REQUIRES_LIEN_RELEASE`) are live; `postLedgerEntry:141` and
`labor.ts#assertWithholdingReconciled:221` enforce balanced, once-only posting. No flower
lot can reach a sale outlet, so none of these guards can be observed for a flower transaction.

**Exact fix.** Wire every flower outlet to `lienSaleGuard` and the settlement ticket path, and
assert a graded lot is consumed once with a single ledger posting and a unique receipt id.

- Positive regression: a flower sale posts one cash/receivable entry and honours a lien release.
- Negative regression: a second sale of the same lot or a lien-blocked sale returns a typed code with no cash movement.

---

## FBE-09 — Medium — No flower asset in NAV

**Finding.** `scoring.ts#computeNav:757`, `#computeDetailedNav:1484`,
`#navAssetTotalCents:1022`, `#navLiabilityTotalCents:1048`, `#terminalNavAssessment:1292`
and `state/nav.ts#terminalNavCents:65` reconcile assets/liabilities for known structures and
inventory. With no cooler/grading asset and no flower lot/receivable, no flower asset can be
counted — or double counted — at the year boundary.

**Exact fix.** Add the flower cooler and grading line as asset kinds with single NAV
registration, route outstanding expenses/receivables through the existing NAV buckets, and
assert no asset is counted together with its resale proceeds.

- Positive regression: year-boundary NAV includes the cooler/grading assets once and the flower receivables at par.
- Negative regression: removing a sold asset removes its NAV value; no proceeds are counted twice.

---

## FBE-10 — Medium — No flower-specific failure codes

**Finding.** Generic guards are specific for known paths: caller price cannot override
`settledLotPriceCents:123`, `marketCrop:535` alias restrictions, `lienSaleGuard:661`,
`DUPLICATE_BATCH` in `processValueAddedBatch:519-527`, and zero-quote settlement
(`:137-147`). No code exists for a flower caller price, bushel revenue, free labour, waived
cooler/packaging, cull-as-grade-a, demand exceedance, double sale or stale NAV asset.

**Exact fix.** Add flower-specific typed rejection codes at the corresponding guards, each
non-destructive and disclosing the next enabling tool.

- Positive regression: each guard returns its named code with no cash/inventory mutation.
- Negative regression: a valid flower sale still posts once.

---

## FBE-11 — Low — Design docs omit the enterprise (CA)

**Finding (CA).** A full-text read of all non-test `lat.md/*.md`, root `README.md` and
`CHANGELOG.md` returned zero flower-enterprise/bunch-margin text. `lat.md/plan-prompts.md:41`
lists seven finance prompts and `:55` requires missing-source citations to be retained.

**Exact fix.** After implementation, add a `lat.md/enterprise-economics.md#Flower enterprise`
section linking the bunch revenue, per-cut cost stack, demand cap, ledger and NAV symbols.
Do not edit `lat.md/` in this audit.

- Positive regression: links resolve under `lat check`.
- Negative regression: removing a symbol breaks its doc link.

---

## Non-findings (live generically, unreachable for flowers)

`cropEconomicIndicators`, `grossRevenueCentsPerAcre`, `seedCostCentsPerAcre`,
`nitrogenCostCentsPerAcre`, `provenanceGaps`, `settledLotPriceCents`, `GRADE_DISCOUNTS`,
`qualityAdjustedPriceCents`, `contractFallbackPriceCents`, `contractSettlementMode`,
`buildSettlementTicket`, `dailyLaborCycle`, `settleWorkerPay`, `leaseMachineCostCents`,
`processValueAddedBatch`, `advanceInfrastructureNight`, `advanceStoredCropQuality`,
`lienSaleGuard`, `postLedgerEntry`, `assertWithholdingReconciled`, `computeNav`,
`computeDetailedNav`, `terminalNavAssessment`, `scoreFarmRun`, `assertStateInvariants`,
`buildObservation`, `runTick`. Each lacks a flower enterprise caller; that absence, not the
helper, is the defect.
