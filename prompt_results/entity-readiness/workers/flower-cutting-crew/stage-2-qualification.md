# Stage 2 - Qualification for a flower cut

Question: does `SPECIALTY_FOR_OPERATION` map the flower-cut operation to the cutting specialty, and does `operatorQualifiedForOperation` refuse an unqualified worker so a flower cut cannot be silently staffed by a random hand?

## Verdict

**Not functional for the live cut.** The mapping exists for a `cut_flowers` operation, but no flower harvest is ever booked with that operation: every harvest order uses operation `harvest`, which requires `machine_operator`. The cutter specialty is therefore dead on the live path, and the per-cut labour posting does not check it either.

## Evidence matrix

| Check | Authority / exact symbol | Evidence class | Result |
| --- | --- | --- | --- |
| `cut_flowers` operation registered | `src/farmbench/engine/scheduler/work-orders.ts#WORK_ORDER_OPERATIONS` (line 93) | source-verified | Pass |
| `cut_flowers -> flower_cutter` mapping | `src/farmbench/engine/scheduler/index.ts#SPECIALTY_FOR_OPERATION` line 267 | source-verified | Pass |
| `harvest -> machine_operator` mapping | Same table line 257 | source-verified | Pass |
| Flower harvest books which operation | `src/farmbench/tools/registry-work-order-harvest.ts:573-580` `createOperationWorkOrder(state, 'harvest', ...)` for every crop, including flowers | source-verified | **Fail - FCC-01** |
| Qualification gate | `scheduler/index.ts#operatorQualifiedForOperation` lines 339-356: a mapped operation requires the exact specialty | source-verified | Pass (but sees `harvest`) |
| Per-cut posting checks specialty/skill | `src/farmbench/engine/labor.ts#postFlowerCutLabour` lines 251-296 reads employed, PPE, hours and shift cap only | source-verified | **Fail - FCC-02** |
| Skill changes cut rate/quality | `labor.ts#flowerCutHoursValueFactor` scales lot value from booked hours (`crop-completion.ts:1524-1533`); `workerSkillFactor` is not consulted on the cut | source-verified | Partial |
| Flower-cutter machine scope | `src/farmbench/catalog/equipment.ts` includes `cut_flowers` in crop scope (line 29) | source-verified | Pass |

## Trace

The intended design is: a flower harvest order carries operation `cut_flowers`, so `SPECIALTY_FOR_OPERATION['cut_flowers'] = 'flower_cutter'` makes `operatorQualifiedForOperation` accept only a hand whose seam specialty is `flower_cutter` (and reject a plain `machine_operator`). In current source the harvest builder always passes the literal `'harvest'` to `createOperationWorkOrder`, so the order binds `machine_operator` and the `cut_flowers` row is unreachable. The completion path then books per-cut labour for whatever `order.operatorId` is, without re-checking specialty or the 0.6 skill floor. An unspecialized or milker hand can therefore perform (and be paid for) a flower cut, while a qualified `flower_cutter` without `machine_operator` is refused at binding.

## Findings

- **FCC-01 (High)** - flower-cutter specialty never qualifies the live flower harvest.
- **FCC-02 (High)** - per-cut posting does not check cutter specialty/skill.

See [findings-and-fixes.md](./findings-and-fixes.md).
