# Stage 08 - Harvest timing (canola)

**Stage question:** Are the Jul 25 - Aug 15 window, 10-15% typical moisture, 8-9% ideal, 8-10% safe, the 50 lb/bu basis and the 13% severe gate consumed at settlement and published, with pod-shatter exposure, so a drydown forecast is visible before booking the combine?

**Evidence base:** source-only (no runtime probe).

## Gate verdicts

| Gate | Verdict | Evidence class |
|---|---|---|
| Exposed | Pass | source-verified |
| Reachable | Pass | source-verified |
| Executed | Partial (whole-field yes; zone harvest records null moisture) | source-verified |
| Effective | Partial | source-verified |
| Observable & recoverable | Pass | source-verified |
| Settled & durable | Partial (zone lot has no moisture) | source-verified |
| Repeatable & economical | N/A (timing stage) | source-only |

## Evidence matrix

| Claim | Exact location | Evidence class | Verdict |
|---|---|---|---|
| Harvest window Jul 25 - Aug 15 | `src/farmbench/catalog/data/crops/canola.json:45-58` | source-verified | present |
| Typical 10-15%, ideal 8-9%, safe 8-10%, severe 13%, 50 lb/bu | `src/farmbench/catalog/data/grain-handling.json` (`crop_id: canola`) | source-verified | present |
| `estimateFieldHarvestMoisturePct` | `src/farmbench/engine/harvest-moisture.ts:30`; called `:300` | source-verified | live whole-field |
| `moistureCoupledHarvestLossPct` | `src/farmbench/engine/harvest-moisture.ts:373`; called `crop-completion-harvest.ts:579` | source-verified | live |
| `drydownMoisture` | `src/farmbench/engine/harvest.ts:250` | source-verified | exported |
| `moistureDiscountCents` | `src/farmbench/engine/harvest.ts:300` | source-verified | exported |
| `shatterLossFactor` / `lodgingLossFactor` | `src/farmbench/engine/timing-curves.ts` | source-verified | live whole-field |
| Canola pod-shatter exposure | `src/farmbench/engine/crop-quality.ts:2070-2092`; consumed `crop-completion-harvest.ts:1123` | source-verified | live whole-field |
| Severe gate at the elevator (13%) | `src/farmbench/tools/registry/markets-tool-sell-spot.ts:460-499`; `src/farmbench/engine/elevator.ts:394` | source-verified | live |
| Zone harvest passes null moisture | `src/farmbench/engine/crop-zone-commit.ts:488-497` -> `crop-zones.ts:1092` | source-verified | reduced |

## End-to-end trace

`harvest_field` -> `applyCropWorkOrderCompletion` -> `estimateHarvestMoisture` -> `moistureCoupledHarvestLossPct` + shatter/lodging -> `harvestedYield` -> `harvestToInventory` (moisture/test weight persisted) -> `sell_spot` severe gate via the canola profile.

## Source-verified specifics

- Canola shatter is bounded (max 25%) and grows with delayed days and wet nights (`canolaShatterPct`), and a shatter >= 20% caps the lot at US No. 2 (`crop-completion-harvest.ts:1161`). An over-mature canola stand is alerted in `observe-alerts.ts:1327-1338`.
- The 50 lb/bu basis is the canonical bushel weight (`core/units.ts:36`), used for bin capacity and elevator fees.

## Gaps

- On the zoned harvest path the lot is minted with `moisturePct: null`, so moisture-coupled loss, drying, the moisture dock and the severe-gate evidence are not settled from the real harvest. Canola shatter is also not applied there. (CAN-01, CAN-04.)
