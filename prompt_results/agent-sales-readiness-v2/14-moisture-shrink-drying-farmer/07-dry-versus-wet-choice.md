# Stage 7: Dry-versus-wet choice

## Scope

Compare the two routes under `--seed 1`; both must settle real cash, not just print a notice.

## Docs consulted

- `lat.md/crop-operations.md#Hauling and storage` — on-farm drying and the elevator alternative.
- `lat.md/enterprise-economics.md#Chains and sale paths` — net proceeds and payable price.
- `lat.md/crops.md#Harvest grading and settlement` — grade and moisture rules.

## Seed-1 comparison (`runtime-probed`)

Setup: 1,000 bu corn, moisture 20%, grade `"high moisture"`, `valueCents: 500,000`, market quote 460c/bu, clock day 300. The lot is placed at the elevator to isolate moisture math; haul freight is excluded from both routes.

| Route | Actions | Result |
|---|---|---|
| Wet spot | `sell_spot` | `OK`; paid 932.5 bu at effective 405c; drying fee 30,000c; friction 884c; **cash +346,779c** |
| Wet elevator | `settle_elevator` | `OK`; ticket net **347,663c**; shrink 67.5 bu; fee 30,000c; grade `"high moisture"` |
| Dry to 13% then spot | `manage_storage dry_batch` → `sell_spot` | `OK`; dry cash **−76,119c**; 920 bu at effective 451c → +413,883c; **net +337,764c** (worse than wet by 9,015c) |
| Dry to 15% then spot | `manage_storage dry_batch` → `sell_spot` | `OK`; dry cash **−57,165c**; 941 bu at effective 451c → +423,330c; **net +366,165c** (better than wet by 19,386c) |
| Dry to 15% then elevator | `manage_storage dry_batch` → `settle_elevator` | `OK`; dry cash −57,165c; settlement **424,391c**; **net +367,226c** (better than wet by 19,563c) |

- Both routes settle real cash and mutate inventory/ledger. The wet route is not a notice-only dead end; the dry route is not either.
- Drying does regrade the lot from `"high moisture"` to `"US No. 2"` and raises the effective quote from 405c to 451c.
- Dry-to-15 beats dry-to-13 by 28,401c because it removes only 5 moisture points instead of 7 and avoids the extra fuel burn (100 gal vs 140 gal) and extra shrink (58.8 bu vs 80.5 bu).

## What is broken or missing

1. **The orientation and default action recommend the losing target.** `storage.drying` sets `targetMoisturePct: safeMinPct` (13 for corn) and `dry_batch` defaults to the same safe-minimum ([observe-views-slices.ts:621-647](/workspace/farmer-bench/src/farmbench/engine/observe-views-slices.ts:621), [storage.ts:1300-1304](/workspace/farmer-bench/src/farmbench/tools/registry/storage.ts:1300)). At seed 1 and 460c corn, drying to 13% destroys 9,015c versus selling wet, while drying only to the top of the safe band (15%) earns 19,386c more. The agent has to override the preview to avoid the trap.
2. **The route comparison is biased by the grade bug.** At 15% and 13%, `grainGradeAfterDrying` returns US No. 2 because the safe-band parameter is only passed for sorghum ([crop-quality.ts:2996](/workspace/farmer-bench/src/farmbench/engine/crop-quality.ts:2996), [drying.ts:945](/workspace/farmer-bench/src/farmbench/engine/drying.ts:945)). With the documented US No. 1 result, the dry route would earn an additional ~2% of price.
3. **The wet `sell_spot` route has 884c friction but the elevator route has hauling costs that are not in this comparison.** This probe moved the lot directly to the elevator; a full season must still call `haul_load`/`schedule_delivery` to deliver, which prices freight and queue time. The moisture math itself is comparable, but the full dry-vs-wet decision must include hauling.
4. **The observation's `drying` estimate omits the elevator alternative side-by-side.** It reports on-farm dryer shrink/cost but not the `elevatorScaleShrink`/`elevatorDryingFeeCents` alternative; the matrix that should show the alternative omits shrink and grade.

## Fixes

- Default the recommended drying target to a net-revenue-maximizing target or publish both `safeMin` and `safeMax` scenarios with total cash outlay in the `storage.drying` slice.
- Fix `grainGradeAfterDrying` for every grain/oilseed so the dry route receives the documented grade.
- Add the `wetLotSettlementAdjustment` + `settledLotPriceCents` route figures to the sale row so the agent can compare dry vs wet before calling `dry_batch`.

## Evidence

- `source-verified`: `harvest.ts#drydownMoisture`, `drying.ts#estimateDrying`/`#dryGrainLot`, `market-sale-paths.ts#wetLotSettlementAdjustment`, `storage.ts#dryBatch`, `crop-quality.ts#grainGradeAfterDrying`.
- `runtime-probed`: all five seed-1 route runs above; full JSON in [verification.md](verification.md).
