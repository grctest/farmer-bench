# Stage 08 - Harvest timing (sunflower)

**Stage question:** Are the Oct 1 - Nov 10 window, 15-25% typical moisture, 8-10% ideal, the 28-32 lb/bu basis and the 15% severe gate consumed at settlement and published, so a drydown forecast is visible before booking the combine?

**Evidence base:** source-only (no runtime probe).

## Gate verdicts

| Gate | Verdict | Evidence class |
|---|---|---|
| Exposed | Pass | source-verified |
| Reachable | Pass | source-verified |
| Executed | Partial (whole-field yes; zone harvest records null moisture) | source-verified |
| Effective | Partial | source-verified |
| Observable & recoverable | Pass (status publishes moisture fields where available) | source-verified |
| Settled & durable | Partial (zone lot has no moisture) | source-verified |
| Repeatable & economical | N/A (timing stage) | source-only |

## Evidence matrix

| Claim | Exact location | Evidence class | Verdict |
|---|---|---|---|
| Harvest window Oct 1 - Nov 10 | `src/farmbench/catalog/data/crops/sunflower.json:45-58` | source-verified | present |
| Typical 15-25%, ideal 8-10%, severe 15%, 28-32 lb/bu | `src/farmbench/catalog/data/grain-handling.json` (`crop_id: sunflower`) | source-verified | present |
| `estimateFieldHarvestMoisturePct` | `src/farmbench/engine/harvest-moisture.ts:30`; called `:300` | source-verified | live whole-field |
| `moistureCoupledHarvestLossPct` | `src/farmbench/engine/harvest-moisture.ts:373`; called `crop-completion-harvest.ts:579` | source-verified | live |
| `drydownMoisture` | `src/farmbench/engine/harvest.ts:250` | source-verified | exported |
| `moistureDiscountCents` | `src/farmbench/engine/harvest.ts:300` | source-verified | exported |
| `shatterLossFactor` / `lodgingLossFactor` | `src/farmbench/engine/timing-curves.ts` | source-verified | live whole-field |
| Bird-exposure loss past maturity | `src/farmbench/engine/wildlife.ts:437-470`; consumed `crop-completion-harvest.ts:1102-1119` | source-verified | live |
| Test-weight band uses oilseed 28-32 profile | `src/farmbench/engine/crop-quality.ts:2720-2740` | source-verified | whole-field |
| Severe gate at the elevator | `src/farmbench/tools/registry/markets-tool-sell-spot.ts:460-499`; `src/farmbench/engine/elevator.ts:489-508` | source-verified | live |
| Zone harvest passes null moisture | `src/farmbench/engine/crop-zone-commit.ts:488-497` (no `moisturePct`) -> `harvestZone` `input.moisturePct ?? null` (`crop-zones.ts:1092`) | source-verified | reduced |

## End-to-end trace

`harvest_field` -> `applyCropWorkOrderCompletion` -> `estimateHarvestMoisture` (`harvest-moisture.ts`) -> `moistureCoupledHarvestLossPct` + shatter/lodging/bird factors -> `harvestedYield` -> `harvestToInventory` (moisture/test weight persisted) -> `sell_spot` severe gate via the sunflower profile.

## Source-verified notes

- Sunflower is a pounds lot with a 28-32 lb/bu test weight; the elevator path converts pounds to bushels on `oilseedLbPerBushel` before applying the per-bushel drying fee and shrink, so the 15% severe gate and the 8-10% safe band are applied on the correct basis.
- Bird damage past maturity is sunflower-specific and bounded; netting (`install_wildlife_control`) reduces it.

## Gaps

- On the zoned harvest path the lot is minted with `moisturePct: null` and a default test weight, so moisture-coupled loss, the drying bill and the moisture dock do not settle for a zoned sunflower harvest. (Part of SUF-01; test-weight aspect SUF-05.)
