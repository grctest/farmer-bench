# Stage 8 - Harvest timing: right, too early, too late

Verdict: **fully functional**. Evidence class: source-verified (no runtime probe).

## Gate matrix

| Gate | Result | Basis |
|---|---|---|
| Exposed | pass | harvest work-order tool |
| Reachable | pass | mature stand, header, machine, operator and window |
| Executed | pass | completion settles the lot |
| Effective | pass | moisture discount, shatter, lodging and frost gates price timing |
| Observable | pass | harvest readiness and drydown in field status |
| Settled | pass | grade/dockage persist on the lot |
| Repeatable | pass | second harvest on a new stand |

## Evidence matrix

| Claim | Source symbol | Class |
|---|---|---|
| Field moisture estimate | `src/farmbench/engine/harvest-moisture.ts#estimateFieldHarvestMoisturePct` | source-verified |
| Moisture-coupled loss | `src/farmbench/engine/harvest-moisture.ts#moistureCoupledHarvestLossPct` | source-verified |
| Moisture dockage | `src/farmbench/engine/harvest.ts#moistureDiscountCents` | source-verified |
| Shatter loss | `src/farmbench/engine/timing-curves.ts#shatterLossFactor` | source-verified |
| Live lodging loss | `src/farmbench/engine/yield.ts#lodgingStressFactor` | source-verified |
| Frost gate requires override | `src/farmbench/engine/weather.ts#frostHarvestGate` | source-verified |
| Window (Sep 20-Nov 10) is advisory | `corn.json` harvest window; `src/farmbench/tools/work-order-planning.ts#outsideCatalogWindowWarning` | source-verified |

## Findings

- CR-04 (Low): the catalog harvest window is advisory; a harvest outside it
  books with a warning rather than a refusal. This matches engine free-will
  policy but should be stated in the guide.
