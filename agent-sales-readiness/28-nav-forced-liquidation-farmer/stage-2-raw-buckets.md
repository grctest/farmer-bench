# Stage 2 — Raw buckets

`collectRawSums` is the single pricing entry point for NAV, and the buckets it sums correspond to assets the agent can genuinely own: cash, inventory lots, machinery, structures, livestock, apiary, growing crops, perennial stands, owned land, receivables, prepaid expenses, co-op equity, automation, sensors and water rights. The fold is real and has live callers, but the growing-crop bucket is already hair-cut before haircuts are applied, and no field in the sum reconciles a book bucket to the cash the corresponding sale would produce.

## What works

- `collectRawSums` (`src/farmbench/engine/scoring.ts:325-392`) is called exactly once per basis by `navCore` (`:468-474`) and folds `state.inventory` lot `valueCents`, machine/structure `resaleValueCents`, livestock/apiary `valueCents`, land parcels (`landMarketValueCents`, `:745-755`), ledger receivables/prepaids, co-op equity, automation/sensor/water-right capital and debt/obligations. Every input is real state, not a placeholder.
- The pricer seam (`AssetPricers`, `defaultPricers` at `scoring.ts:75-91`) keeps crop valuation in `cropAssetValues` (`:713-742`) and lets tests substitute pricers; `growingCropValueCents` and `perennialStandValueCents` are invoked there and in the zoned path (`engine/realism/zone-nav.ts:12-13,45-54`). [[lat.md/scoring#NAV and outcomes]]
- `reconcileNavBreakdown` / `assertNavBreakdownReconciles` (`scoring.ts:681-710`) verify that component parts sum to the headline total, and `computeDetailedNav` (`:1067-1078`) supplies zone/lot/head lines that reconcile to `computeNav`.
- Land and receivables are saleable/realizable: land parcel `marketValueCents` is priced at `:745-755` and `landEnterpriseReceivableCents` (`:162-176`) adds active enrollments; forward collections settle through `settleDueCollections` ([[lat.md/marketing-channels#Forward contracts and collections]]).

## What is broken or missing for an AI agent

- **Growing bucket is pre-haircut.** `growingCropValueCents` multiplies biological yield × net price × `PROVISIONAL_GROWING_CROP_HAIRCUT = 0.85` (`engine/crop-valuation.ts:10,40-53`), so the raw `sums.growing` fed to `assembleNav` is already 85% of estimates. `perennialStandValueCents` uses a separate `remainingLife × 0.5` cap (`crop-valuation.ts:66-84`). There is one published constant and no calibration tying either to realized sale proceeds.
- **No bucket-to-proceeds reconciliation.** `collectRawSums` prices inventory at `lot.valueCents` (`scoring.ts:330-338`), while a sale settles at the grade-adjusted engine quote (`tools/registry/markets.ts:440-469`; `engine/market-sale-paths.ts:101-192`). No live caller compares the two, so a book bucket can diverge from the cash it eventually realizes without any signal.
- **Environmental quality is a par book adjustment.** `environmentalQualityCents` (`scoring.ts:233-323`) adds structure-condition, soil, neighbour-standing and honey-grade adjustments at par to *both* bases (`:436,455`) and has no realization path or haircut; `HONEY_GRADE_FACTORS` (`:192-197`) mirrors market multipliers but is a book-only copy.
- **Ecosystem credits are omitted entirely** (Stage 4): there is no `ecosystem` field in `RawNavSums` (`scoring.ts:94-114`) or `NavBreakdown` (`:33-58`).

## How to fix

- Remove `PROVISIONAL_GROWING_CROP_HAIRCUT` from the book value and let the single `FORCED_LIQUIDATION_HAIRCUTS.growing` table own all liquidation discounting; calibrate the remaining book estimate against harvested-lot `valueCents`.
- Add a `reconcileBookToRealized` report that, per lot/stand, compares `valueCents` at harvest with the settled proceeds from `sellSpotLot` and surfaces the delta in `get_nav_breakdown`.
- Give the environmental-quality adjustment a haircut key (or an explicit "unrealizable, book-only" flag) so parity in the forced basis is an auditable decision rather than an accident.

## Evidence

Source-verified callers: `scoring.ts:75-91,94-114,162-176,233-323,325-392,468-474,681-710,713-755,1067-1078`; `crop-valuation.ts:10,34-85`; `realism/zone-nav.ts:12-13,45-54`; `tools/registry/markets.ts:440-469`; `engine/market-sale-paths.ts:101-192`. Probe unavailable (EIO-class/undefined-JSON abort on seed 1; see F-08).
