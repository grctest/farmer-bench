# Root-crop storage farmer — agent readiness v6

One overall verdict: **Partially functional**.

Root harvest quality (blight, cure, sugar/tare, storage quality), dedicated root storage with weight-capacity conversion, Night decay, and grade-adjusted `sell_spot` settlement all reach live engine state and cash. Grain drying/bin prep is correctly excluded. The catalog short-term holding window is only advisory, and no runtime success is claimed.

## Technical support

**Partially functional.** `src/farmbench/engine/crop-quality.ts#harvestQualityOverlay` attaches `storageQuality` (curing days, storability, loss) to potato/sugar-beet lots; `src/farmbench/tools/registry/storage.ts#storageToolEntries#store_root_crop` uses `rootQuantityCwt`/`rootOccupancyCwt` with cwt/t/short-ton conversion; `advanceStoredCropQuality` runs on Night completions. `sell_spot` prices via `src/farmbench/engine/market-sale-paths.ts#settledLotPriceCents`, consuming the lot's recorded value with no caller mark.

## Economic result

**Not verifiable.** No fixed-seed dispatcher/provider run was executed. Storage capital, spoilage, freight, and grade downgrades post real cash, but persona profitability is not measured.

## Scope

Potatoes and sugar beets only: blight/soil, graded harvest, curing and storage, quality decay, and supported sale paths. Grain elevators, livestock, bees, and value-added processing are out of scope except shared storage/sale plumbing. Seed 1 (header only, not executed), `standard` ruleset, default opening, 365-day horizon.

## Method and evidence labels

Source-first registry → schema → dispatcher → handler → engine → Night → observation → ledger/NAV → invariants tracing. Labels: **source-verified**, **committed-artifact**, **historical** (leads only). Nothing is **runtime-probed**.

## Severity counts

Critical 0, High 0, Medium 1, Low 0.

## Stage documents

| Stage | Document | Verdict |
|---|---|---|
| 1 Orientation | [stage-1-orientation.md](stage-1-orientation.md) | Fully functional |
| 2 Acquisition and planting | [stage-2-acquisition-and-planting.md](stage-2-acquisition-and-planting.md) | Fully functional |
| 3 Tending | [stage-3-tending.md](stage-3-tending.md) | Fully functional |
| 4 Harvest | [stage-4-harvest.md](stage-4-harvest.md) | Fully functional |
| 5 Cure and store | [stage-5-cure-and-store.md](stage-5-cure-and-store.md) | Partially functional |
| 6 Sale | [stage-6-sale.md](stage-6-sale.md) | Fully functional |
| 7 Profit and repeatability | [stage-7-profit-and-repeatability.md](stage-7-profit-and-repeatability.md) | Partially functional |

## Top open issues

- **F24-01 (Medium):** catalog `short_term_holding_hours` for root profiles is used only to derive sugar-beet curing days; there is no holding-window warning when a stored root lot exceeds its catalog window.

See [findings-and-fixes.md](findings-and-fixes.md) and [verification.md](verification.md).
