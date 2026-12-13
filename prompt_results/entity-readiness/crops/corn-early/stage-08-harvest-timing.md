# Stage 8 - Harvest timing

## Verdict

**Partially functional.** The hybrid's Sep 5-Oct 15 harvest window is earlier than corn's, and moisture/drydown/shatter/lodging are live at settlement with the inherited corn grain-handling profile. The window is not a hard gate on execution (CE-08).

## Evidence matrix

| Gate | Evidence | Exact symbol | Class |
|---|---|---|---|
| Window | Catalog Sep 5-Oct 15 (corn: Sep 20-Nov 10) | `src/farmbench/catalog/data/crops/corn_early.json` | source-verified |
| Inherited profile | `grainHandlingProfileIdFor('corn_early') -> 'corn'`; the harvest caller resolves the corn profile explicitly | `src/farmbench/engine/drying.ts` (line 420), `src/farmbench/engine/crop-completion-harvest.ts` (line 514) | source-verified |
| Moisture bands | Typical 20-28%, ideal 15-20%, safe storage 13-15%, severe gate 22%, 56 lb/bu, shrink 1.3-1.4c/pt, drying 4-8c/pt (corn profile) | `src/farmbench/catalog/data/grain-handling.json` | source-verified |
| Moisture estimate | Calibrated corn drydown used by harvest and status | `src/farmbench/engine/harvest-moisture.ts#estimateCalibratedHarvestMoisturePct`, `#estimateFieldHarvestMoisturePct` | source-verified |
| Early | High moisture: shrink + drying fee, lower test weight, immature grade cap | `src/farmbench/engine/elevator.ts`, `crop-completion-harvest.ts` | source-verified |
| Late | Shatter and lodging losses grow with delay; wet autumn raises disease/mycotoxin | `crop-completion-harvest.ts` (lines 590-604), `timing-curves.ts#shatterLossFactor` | source-verified |
| Moisture-coupled loss | Loss depends on harvest moisture | `harvest-moisture.ts#moistureCoupledHarvestLossPct` | source-verified |
| Drydown forecast | Projected moisture is published before booking the combine | `src/farmbench/engine/harvest.ts#drydownMoisture` | source-verified |
| **Window not enforced** | `harvest_field` does not refuse outside Sep 5-Oct 15; the window is read for the guide, observation and equipment-lifting timing | `src/farmbench/catalog/crops.ts#cropCalendarWindow`, `src/farmbench/tools/registry/machinery.ts` | source-verified (CE-08) |

## Trace

The shorter season moves the harvest window earlier, which is exactly the hybrid's frost-escape strategy, and the moisture model is the shared corn one, resolved through the explicit alias rather than a missing-profile default. Timing remains a continuous economic trade-off: early pays drying and shrink, late pays shatter, lodging and disease. The date window itself is advisory for execution.

## Findings

- **CE-08 (Low)** - the harvest window is not enforced on harvest execution.
