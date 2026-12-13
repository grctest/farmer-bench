# Stage 4 - First cut

Fixed setup: seed 42, standard ruleset, standard opening scenario, 365-day
horizon. Runtime not re-probed. Evidence class: **source-verified**.

## Verdict

**Fully functional.** A harvest at flowering mints one unique bunch-denominated provenance lot, charges cut labour, settles nutrients, and leaves the stand open for the next cut unless it was the final cut.

## Evidence matrix

| Gate | Public tool/action | Schema/registration | Handler | Mutation | Scheduler/Night caller | Persisted state/invariants | Observation/alert | Ledger/NAV | Exact source symbol | Class |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Exposed | `harvest_field` | order 18-19, M/A/E | harvest entry | completes stand cut | scheduler | `flowerCutting` | - | labour | `tools/registry/field-work.ts#fieldWorkToolEntries` | source-verified |
| Reachable | cut window | `flowerHarvestReady` | - | refuses outside window/exhausted | - | cut state | - | - | `flower-contract.ts#flowerHarvestReady`; `flowerCutWindowAllows` | source-verified |
| Executed | completion | - | `applyFlowerHarvestCompletion` | lot, stand reset | `crop-completion.ts:1365` | stand stage/GDD/quality | - | - | `crop-completion.ts:1365-1600` | source-verified |
| Effective | unique lot | - | `harvestToInventory` | id `FL-<order.id>` | - | inventory | - | inventory value | `crop-completion.ts:1538-1565` | source-verified |
| Effective | bunch unit | `FLOWER_SALE_UNIT` | - | unit `bunch` | - | - | - | - | `flower-contract.ts#FLOWER_SALE_UNIT` | source-verified |
| Effective | mass conversion | - | `flowerBunchesToPounds` | lb for nutrients | - | - | - | nutrient export | `crop-completion.ts:1502-1520` | source-verified |
| Effective | cut labour | - | `postFlowerCutLabour` | wage liability | - | posting key per year-cut | - | cash/wages | `engine/labor.ts:235+`; `crop-completion.ts:1517` | source-verified |
| Reachable | cooler | `flowerCoolingGate` | - | pauses order | - | stand intact | `COOLING_REQUIRED` + enabling tool | - | `crop-completion.ts:1440-1478`; `infrastructure-assets.ts#flowerCoolingGate` | source-verified |
| Rejected | non-flower path | - | `TypeError` on missing cutting/quality | - | - | - | - | - | `crop-completion.ts:1373-1386, 1487-1499` | source-verified |

## Trace

- Harvest re-checks readiness at completion, so a booking made in a window cannot settle after it closes, after the cycle is exhausted, or against a failed stand (`crop-completion.ts:1378-1398`).
- Without a serviceable cooler the order is set back to queued with `COOLING_REQUIRED`, the stand is left intact and a deduplicated notice names `build_structure`/`repair_structure` (`crop-completion.ts:1440-1478`).
- The lot is `FL-<order.id>`, unit `bunch`, with flower grade, ornamental storage quality and cooler setpoints, and no bushel moisture/test weight (`crop-completion.ts:1518-1565`).
- Cut labour is posted once per year-cut key (zoned cuts add the zone scope), and a non-final cut resets the stand to planted with GDD 0 and quality 1 while incrementing `cutsThisYear` (`crop-completion.ts:1527-1598`).

## Findings

- **FL-02 (Medium).** The cooler gate is a hard prerequisite at the first cut, and the cooler carries a fixed 900 c/day base energy plus handling (`infrastructure-assets.ts:387, 667`). This is correct but a material fixed cost an agent must discover; the orientation read names the enabling tool, so it is friction rather than a defect.
