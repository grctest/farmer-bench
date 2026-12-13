# Stage 1 - Identity, catalog and discovery

**Prompt claim.** The intended line id is `flower_grading_line` ("Flower bunch grading / cooling / packing line"). Verify `PROCESSING_LINES` includes it, `buildProcessingLine` creates one bounded, priced, NAV-bearing line, and the line's tool actions are exposed exactly once. The prompt says no such line exists today and asks for a Critical finding.

**Stage verdict: Partial.** The exact `flower_grading_line` value-added identity does not exist, but a `flower_grading` post-harvest bench does. The absence is recorded at High, not Critical, because a working flower-grading/packing seam exists under another id and the sale path is not blocked by the missing id.

## Evidence matrix

| Requirement | Evidence | Class | Result |
|---|---|---|---|
| `PROCESSING_LINES` includes `flower_grading_line` | `src/farmbench/engine/value-added-processing.ts#PROCESSING_LINES` (`value-added-processing.ts:56-197`) - eight kinds: cheese, butter, canning, freezing, curing, bouquet, wreath, dried_flowers | source-verified | **ABSENT - FG-01** |
| A flower grading line exists at all | `src/farmbench/engine/postharvest.ts#POSTHARVEST_LINES.flower_grading` (`postharvest.ts:90-101`): capital 350,000, capacity 300 kg/day, labour 12 min/kg, energy 2c/kg, premium 15%, trim 0, grade `florist_a` | source-verified | PRESENT (different seam) |
| Build path creates it | `build_postharvest_line` (`crop-animal-expansion.ts:70-103`) -> `buildPostharvestLine` (`postharvest.ts:355-429`), NAV structure `:411-424` | source-verified | PASS |
| Bounded | `MAX_POSTHARVEST_LINES = 8` (`:160`); per-kind `ALREADY_INSTALLED` (`:366-369`) | source-verified | PASS |
| Priced | labour/energy per kg (`:527-534`); 15% premium (`:96`) | source-verified | PASS |
| Tool actions exposed exactly once | `build_postharvest_line` 141, `process_harvest_lot` 142, `get_postharvest_status` 143 (`crop-animal-expansion.ts`); bouquet: `build_processing_line` 144.2, `process_value_added_batch` 145.2, `get_value_added_status` 146.2, `dispose_expired_finished_good` 146.3 | source-verified | PASS |
| Declares stages grade -> cool -> pack (and optional bouquet) | no stage field or staged state on either line; the bench has one pass, the cooler is separate infrastructure, the bouquet is a separate line | source-verified | **ABSENT - FG-01/FG-05** |
| Capacity in bunches | capacity is `capacityKgPerDay: 300` (`:94`) | source-verified | **ABSENT - FG-06** |
| Per-batch cost | labour + energy per consumed kg (`:527-534`) | source-verified | PASS |
| `POSTHARVEST_LINES`/`processHarvestLot` can route a cut-flower lot into it | `flower_grading` requires a flower lot (`:483`); `processHarvestLot` handles bunch units via `kgToLotUnit` (`:276-280`) | source-verified | PASS |

## Trace

Discovery: `TOOL_REGISTRY` spreads the expansion group (`build_postharvest_line`, `process_harvest_lot`, `get_postharvest_status`) and the value-added group (`build_processing_line`, `process_value_added_batch`, `get_value_added_status`, `dispose_expired_finished_good`). `availableToolsForState` filters by phase only (M/A/E for mutations, `*` for reads) - no state predicate hides them. The bench is reachable after `build_postharvest_line {kind: 'flower_grading'}`; the bouquet after `build_processing_line {kind: 'bouquet'}`. There is no single "flower grading line" that performs grade, cool and pack; the three capabilities live in three different seams (harvest quality evaluation, cooler infrastructure, grading bench), with the bouquet in a fourth.

## Findings

- FG-01 (High): the named `flower_grading_line` value-added identity, its stage structure and bunch capacity are absent.
- FG-05 (Medium): cooling and packing are not steps of the line.
- FG-06 (Medium): capacity is kg/day, not bunches.
