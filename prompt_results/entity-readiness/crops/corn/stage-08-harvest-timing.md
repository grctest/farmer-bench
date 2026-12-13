# Stage 8 - Harvest timing

## Verdict

**Partially functional.** Moisture estimation, drydown, moisture-coupled loss, shatter and lodging penalties are live at settlement and published, but the catalog's Sep 20-Nov 10 harvest window is not enforced on execution (CG-06); it is a documented window with economic penalties rather than a gate.

## Evidence matrix

| Gate | Evidence | Exact symbol | Class |
|---|---|---|---|
| Moisture estimate | Calibrated corn drydown from humid, rain-free days over the field's weather, with maturity moisture, rewet and base temperature; published by status and used at harvest | `src/farmbench/engine/harvest-moisture.ts#estimateCalibratedHarvestMoisturePct` (calls `estimateFieldHarvestMoisturePct`), `src/farmbench/engine/crop-completion.ts` (line 671) | source-verified |
| Catalog moisture bands | Typical harvest 20-28%, ideal 15-20%, safe storage 13-15%, severe gate 22%, test weight 56 lb/bu | `src/farmbench/catalog/data/grain-handling.json` (corn profile) | source-verified |
| Early harvest | Higher moisture: shrink and drying fee at settlement, lower test weight, immature-grain dock; immature stand caps grade | `src/farmbench/engine/elevator.ts` (moisture discount), `src/farmbench/engine/crop-completion-harvest.ts` | source-verified |
| Late harvest | Shatter and lodging losses grow with delay; wet autumns raise disease and mycotoxin; a hard frost hits grade | `src/farmbench/engine/crop-completion-harvest.ts` (lines 590-604), `src/farmbench/engine/timing-curves.ts#shatterLossFactor` | source-verified |
| Moisture-coupled loss | Harvest loss depends on moisture through `moistureCoupledHarvestLossPct` | `src/farmbench/engine/harvest-moisture.ts#moistureCoupledHarvestLossPct` (called at crop-completion-harvest line 580) | source-verified |
| Drydown forecast | `drydownMoisture` projects moisture forward for planning | `src/farmbench/engine/harvest.ts#drydownMoisture` (line 1036) | source-verified |
| **Window not enforced** | The catalog harvest window is read by the crop guide, observation and equipment-lifting-window checks, but `harvest_field` does not refuse outside Sep 20-Nov 10; maturity and the economic penalties decide. | `src/farmbench/catalog/crops.ts#cropCalendarWindow`, `src/farmbench/tools/registry/machinery.ts` (`liftingWindowRefusal`), `src/farmbench/tools/registry/field-work.ts` | source-verified (CG-06) |
| Forage/early-cut | Forage price factor and early-cut paths are used by hauling/forage flows when the crop is cut for forage | `src/farmbench/engine/crop-haul.ts#foragePriceFactor` | source-verified |

## Trace

Harvest timing is priced continuously instead of gated: the stand matures by GDD, moisture falls (or rises with rain), and each day of delay trades lower moisture (less drying) against shatter/lodging/disease risk. The agent can estimate both sides from published state before booking the combine. The published date window is advisory for execution; only machinery acquisition uses it to refuse an implement that would arrive after the window. An agent that harvests in July pays for it in moisture and immature grade; an agent that waits until December pays shatter, lodging and weather risk.

## Findings

- **CG-06 (Low)** - the catalog harvest window is not a gate on harvest execution, only on observability and equipment-lifting timing.
