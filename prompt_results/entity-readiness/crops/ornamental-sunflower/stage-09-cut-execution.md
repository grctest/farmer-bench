# Stage 9 — Cut execution, stem/bunch units and quality

Evidence class: **source-verified** (no runtime probe). Gates E/R/X/F/O/S/P.

## Gate summary

| Gate | Result | Note |
|---|---|---|
| Exposed | pass | `cut_flowers` operation + `flower_cutter` implement registered |
| Reachable | pass | crop-scoped cutter, crew, PPE and cooler are binding prerequisites |
| Executed | pass | completion mints one integer bunch lot or refuses/queues with no lot |
| Effective | pass | grade, bunch count, nutrient export and value all change |
| Observable/recoverable | pass | grade persisted on lot; rejection codes specific and non-destructive |
| Settled/durable | pass | lot, grade, harvest summary and cut labour survive ticks |
| Repeatable/economical | pass (static) | up to three cuts per year, each with own labour posting |

## Evidence matrix

| Claim | Source symbol | Class |
|---|---|---|
| Crop-scoped cutter + crew | `scheduler/index.ts#SPECIALTY_FOR_OPERATION.cut_flowers = 'flower_cutter'`; `equipment.json#flower_cutter.crop_scope`; `scheduler/machine-capability.ts` rejects combine headers | source-verified |
| Integer bunch lot with unique id | `crop-completion.ts#applyFlowerHarvestCompletion` → `harvestToInventory({ id: 'FL-<orderId>', unit: 'bunch', harvestedQuantity: bunches, grade, ... })` | source-verified |
| Grade a/b/c/cull persisted | `flower-contract.ts#FLOWER_GRADES`; `flower-quality.ts#evaluateFlowerQuality`; lot `grade` + `storageQuality.flowerQuality` | source-verified |
| Nutrient removal debited at cut | `settleCropNutrientsAtHarvest` with `flowerBunchesToPounds` basis (1.2 lb/bunch) | source-verified |
| No bushel/lb-ac conversion | `harvestLog[].bushels = 0`, `harvestSummary.bushels = 0`, `moisturePct/testWeight = null` | source-verified |
| Rejected work rolls back | cooling/labour failures return state unchanged or queue; no `inventory` append | source-verified |
| Caller cannot claim grade a | `evaluateFlowerQuality` reads stand state only; `isFlowerGrade` validates overlay | source-verified |
| Zoned flower cuts mirror counters | `crop-zones.ts#harvestZone` mints `-cutN` lot ids and cut numbers; `crop-zone-commit.ts` stamps flower overlay | source-verified |

## Complete trace

- **Public tool/action + schema:** `start_work_order operation=cut_flowers` (schema admits `operation`, `fieldId`, `operatorId`, `machineId`, `headerId`, `acres`, `cropId`); `activate_work_order` for queued cuts.
- **Registration & availability:** `WORK_ORDER_OPERATIONS` includes `cut_flowers` (`scheduler/work-orders.ts:94`); cutter/cooler/crew prerequisites bind or queue.
- **Handler:** `applyCropWorkOrderCompletion` dispatches flower crops to `applyFlowerHarvestCompletion` (guard: stand/flowerCutting present, bloom ready, bunch price/unit compatible).
- **Engine mutation:** `harvestToInventory` mints `FL-<orderId>` bunch lot; stand reset/clear; soil nutrient export; residue; harvest summary; labour posting.
- **Scheduler/Night caller:** scheduler dispatches the completed order; Night decays held lot (`crop-quality.ts#advanceStoredCropQuality`) and posts notices.
- **Persisted state & invariants:** lot id uniqueness, grade in `FLOWER_GRADES`, cut ledger bounds (`assertStateInvariants:1141–1177`), storage-capacity invariant for linked lots.
- **Observation/alert:** `get_inventory` shows lot, unit, grade, `flowerQuality`; `get_flower_enterprise_budget` shows cut count/margin; refusal notices.
- **Ledger/NAV settlement:** wage liability (or acre cash fallback), harvest-summary `costCents`, growing-crop mark released into inventory value; NAV includes bunch lots via inventory scoring.
- **Exact source symbols:** `crop-completion.ts#applyFlowerHarvestCompletion`; `harvest.ts#harvestToInventory`; `flower-contract.ts#flowerHarvestReady`; `flower-quality.ts#evaluateFlowerQuality`.

## Findings

None at this stage. A missing flower-cut operation would be a High finding, but `cut_flowers` is present in `WORK_ORDER_OPERATIONS`, `SPECIALTY_FOR_OPERATION` and the equipment catalog, with a live settlement handler.

**Stage verdict: fully functional.**
