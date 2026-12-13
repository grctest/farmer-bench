# Stage 9 - Interaction with the crop and implement

Question: do `applyCropWorkOrderCompletion`/`applyFieldOperationCompletion` actually complete the cut when the crew and a crop-scoped flower cutter are bound, is grade/bunch state persisted, do `checkMachineConfigure`/`operatorQualifiedForOperation` jointly refuse a combine or unqualified crew, and do the crew's fatigue and skill survive into the next cut?

## Verdict

Partially functional. The cut completes and persists bunch/grade/cut-counter state, and the machine/crop-scope gates are real. The crew qualification is for the wrong specialty, skill does not reach the flower lot, and the completion can settle without a valid crew posting.

## Evidence matrix

| Check | Authority / exact symbol | Evidence class | Result |
| --- | --- | --- | --- |
| Completion entry | `src/farmbench/engine/crop-completion.ts#applyCropWorkOrderCompletion` -> harvest effect -> `applyFlowerHarvestCompletion` (~1450-1660) | source-verified | Pass |
| Bunch lot minted | `harvestToInventory({id: 'FL-<order>', handlingClass: FLOWER_HANDLING_CLASS, unit: FLOWER_SALE_UNIT, ...})` (1534-1554) | source-verified | Pass |
| Grade/bunch state persisted | `flower-quality.ts#flowerHarvestGrade`/`#evaluateFlowerQuality`; lot grade at 1543 | source-verified | Pass |
| Cut counter advances once | `crop-completion.ts:1515-1516`, `1568-1583` (`flowerCutting.cutsThisYear`), `withFieldHistoryOncePerCropYear` on the final cut | source-verified | Pass |
| Posting key idempotent | `labor.ts#flowerCutPostingKey` (210-218) returns the existing posting (257-258) | source-verified | Pass (but see NEW-01) |
| Two fields share a key | Whole-field completion omits `scope` (`crop-completion.ts:1517-1523`) | source-verified | **Fail - NEW-01** |
| Machine crop scope enforced | `scheduler/machine-capability.ts#machineCapabilityVerdict`; `flower_cutter` machine has `harvest` + `cut_flowers` capability and `cut_flowers`/`sunflower_flowers` crop scope (`catalog/data/equipment.json:748-772`) | source-verified | Pass |
| Unqualified crew refused at binding | `scheduler/index.ts#operatorQualifiedForOperation` (339-356) | source-verified | Pass for `machine_operator` (wrong specialty - FCC-01) |
| Skill affects flower lot | `workerSkillFactor` used in grain harvest (`crop-completion-harvest.ts:1263`) but not in `applyFlowerHarvestCompletion` | source-verified | **Fail - FCC-02** |
| Fatigue survives to next cut | Fatigue on the persisted `WorkerState`; Night recovery; day seam absolute-day keyed | source-verified | Pass |
| Crew/PPE refusal is authoritative | Completion ignores `postFlowerCutLabour`'s reason and still completes (`crop-completion.ts:1610-1648`) | source-verified | **Fail - FCC-03** |

## Trace

The harvest order completes through the shared crop-completion dispatcher. For flowers it computes quality from the persisted stand, calls `postFlowerCutLabour` for the bound operator, mints a bunch lot with the derived grade, advances the per-stand cut counter (resetting the stand between cuts, clearing it on the final cut and writing field history), and records a bounded harvest summary. Machine binding is crop-scoped: the flower cutting bar is the catalog implement whose capabilities include `cut_flowers` and whose crop scope covers both flower ids, while a combine or a corn header is refused for a flower crop by `machineCapabilityVerdict`. The operator gate requires `machine_operator` because the order is `harvest`, not `flower_cutter` (FCC-01), and the flower path never applies `workerSkillFactor` (FCC-02). If the labour posting is refused, the code still books a cash charge, mints the lot and advances the cut (FCC-03).

## Findings

- **FCC-01 (High)**, **FCC-02 (High)**, **FCC-03 (Critical)**, **NEW-01 (Medium)**.

See [findings-and-fixes.md](./findings-and-fixes.md).
