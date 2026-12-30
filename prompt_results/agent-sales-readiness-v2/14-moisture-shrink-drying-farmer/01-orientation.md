# Stage 1: Orientation

## Scope

Does `buildObservation` surface moisture, shrink and drying terms before the agent markets a lot?

## Docs consulted

- `lat.md/enterprise-economics.md#Chains and sale paths` — the grade-adjusted sale path and the documented `settledLotPriceCents` authority.
- `lat.md/crop-operations.md#Hauling and storage` — drying and moisture settlement terms.
- `lat.md/crop-operations.md#Valuation and moisture` — harvest-moisture and quality reads.
- `lat.md/catalog-domains.md#Operations catalogs` — grain handling catalog and elevator gates.

## What works (`source-verified`)

- `buildObservation` ([observe.ts:5509](/workspace/farmer-bench/src/farmbench/engine/observe.ts:5509)) publishes both a `sales` slice and a `storage` slice.
- A reachable `sales.saleableLots` row for a 20% corn lot publishes: `moisturePct: 20`, `grade: "high moisture"`, `gradeDiscountRate: 0.12`, `basePriceCentsPerUnit: 460`, `netQuoteCentsPerUnit: 405`, `safeStorageMoistureMinPct: 13`, `safeStorageMoistureMaxPct: 15`, `wetHoldingHours: 0`, `moistureDiscountCents: 41`, `projectedMoisturePct: 20`, `enablingTool: "sell_spot"` ([observe-views.ts:1596-1810](/workspace/farmer-bench/src/farmbench/engine/observe-views.ts:1596)).
- The `storage.drying` slice is built by calling the same `estimateDrying` helper the dryer uses ([observe-views-slices.ts:609-687](/workspace/farmer-bench/src/farmbench/engine/observe-views-slices.ts:609)). For the same 20% corn lot it published `outputQuantityBu: 919.5`, `shrinkBushels: 80.5`, `fuelGallons: 140`, `fuelCostCents: 70,119`, `costCents: 6,000`, `safeMinPct: 13`, `safeMaxPct: 15`.
- `get_elevator_matrix` publishes per-destination `dryingCents` and `netRevenueCents` (`runtime-probed`: 30,000c drying per destination for 20% corn).

## What is broken or missing

1. **The harvested grain lot is dropped from the sales slice.** `saleable` is built as `[...state.inventory].filter(...).sort(byId).slice(0, SALES_SLICE_LIMIT)` with `SALES_SLICE_LIMIT = 4` ([observe-views.ts:1596](/workspace/farmer-bench/src/farmbench/engine/observe-views.ts:1596), [observe-views-slices.ts:109](/workspace/farmer-bench/src/farmbench/engine/observe-views-slices.ts:109)). The seed-1 starter inventory already has four lots (`L-001` diesel, `L-002` layer-ration, `L-003` straw-bedding, `L-004` spare-parts), so an appended `L-CORN-WET` is omitted. Probe: `saleableLotIds: ["L-001"]`, `injectedRow: null`. The 900-character budget can trim the remaining floor rows as well ([observe-views-slices.ts:116-185](/workspace/farmer-bench/src/farmbench/engine/observe-views-slices.ts:116)).
2. **The orientation shows no elevator scale-shrink or drying-fee terms.** The sale row has `moisturePct` and the advisory `moistureDiscountCents`, but no `shrinkQuantityBu`/`shrinkPct` or `dryingFeeCents` for the destination it recommends. The storage slice shows only the on-farm dryer math. The agent has to call `get_elevator_matrix` for fee information — and that tool omits shrink and grade (see finding F-01).
3. **`get_elevator_matrix` overstates wet settlement by 82,337c–83,877c.** Probe (20% corn, 1,000 bu, seed 1):
   - `get_elevator_matrix` for `spot_elevator`: gross 460,000, drying_charge -30,000, `settlementCents: 430,000`, no shrink, no grade line.
   - Live `settle_elevator` for the same lot: gross 429,137, drying_charge -30,000, grade_discount -51,474, net **347,663**.
   - `get_elevator_matrix` for the ranked `coop_contract`: `settlementCents: 439,000`; live `settle_elevator` pays **355,123**.
   Source: [logistics.ts:946](/workspace/farmer-bench/src/farmbench/tools/registry/logistics.ts:946) builds the preview ticket from the raw market quote, `chosen.dryingCents` and `chosen.discountCents` only; it never calls `settledLotPriceCents` or `wetLotSettlementAdjustment`.
4. **Advisory moisture numbers are inconsistent.** The observation calls `moistureSettlementPreview(..., standardMoisturePct = 15.5)` ([observe-views.ts:1665](/workspace/farmer-bench/src/farmbench/engine/observe-views.ts:1665)) and prints `moistureDiscountCents: 41`; `settle_elevator` passes `dryingGate ?? 15.5`, which is 15 for corn, and prints `moistureDiscountPreviewCents: 46` ([logistics.ts:2046](/workspace/farmer-bench/src/farmbench/tools/registry/logistics.ts:2046)). Neither number is deducted from cash.
5. **`projectedMoisturePct` is not a projection.** `moistureSettlementPreview` is called with the default `drydownDays = 0`, so the row reports `projectedMoisturePct === moisturePct` (probe: 20 at 20%). The published `drydownMoisture` helper has no other caller (see [03-published-discount-helpers.md](03-published-discount-helpers.md)).

## Fixes

- Rank saleable lots by sale-readiness and grain/moisture relevance before slicing; exclude inert lots (fuel, bedding, spare parts) or publish a `saleableLotsDropped` count plus an `get_inventory` pointer. Raise `SALES_SLICE_CHAR_BUDGET` or trim non-decision fields instead of dropping lots ([observe-views-slices.ts:109-185](/workspace/farmer-bench/src/farmbench/engine/observe-views-slices.ts:109)).
- Add per-lot `scaleShrinkPct`, `scaleShrinkQuantityBu`, `dryingFeeCents` and a `settlementPreviewCents` derived from `wetLotSettlementAdjustment` + `settledLotPriceCents` to each `saleableLots` row; keep the existing fields as raw inputs.
- Make `get_elevator_matrix` resolve each lot through `spotQuoteForLot`/`settledLotPriceCents` and `wetLotSettlementAdjustment`, print `moisture_shrink` on the ticket, and label `chosen.discountCents` as the advisory moisture discount, not `gradeDiscountCents` ([logistics.ts:900-1005](/workspace/farmer-bench/src/farmbench/tools/registry/logistics.ts:900)).
- Normalize the preview standard moisture to the crop's `elevator_drying_gate_pct` in both observation and settlement, or label both as advisory and remove the settlement-response preview field.
- Either wire a real projected drydown into `projectedMoisturePct` (pass a positive `drydownDays`) or drop the field.

## Evidence

- `source-verified`: `observe-views.ts#1596-1810`, `observe-views-slices.ts#109-185` and `#609-687`, `logistics.ts#846-1005` and `#2046`.
- `runtime-probed`: seed 1 `get_observation` (starter vs solo lot), `get_elevator_matrix` vs `settle_elevator`; transcripts in [verification.md](verification.md).
