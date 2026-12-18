# Stage 7: Repair and parts

**Stage verdict: Fully functional** — evidence class **source-verified** (no runtime probe).

## Evidence matrix

| Gate | Status | Evidence |
|---|---|---|
| Exposed | PASS | `repairStructureToolEntries` filters exactly `repair_structure`, provider-visible, domain `machinery`, phase M/A/E |
| Reachable | PASS | construct work-order + loader path is documented on the tool and implemented in `start_work_order`/`activate_work_order` |
| Executed | PASS | handler restores condition, recomputes resale, posts once |
| Effective | PASS | condition/storm damage/flood stamp change; resale follows the stable full-condition basis |
| Observable and recoverable | PASS | `PRECONDITION_FAILED` with `start_work_order`/`activate_work_order`, `INSUFFICIENT_CASH` with `borrow_operating_line`, `STRUCTURE_AT_FULL_CONDITION` |
| Settled and durable | PASS | `repairs`/`cash` posting once; `constructReady` cleared after repair |
| Repeatable and economical | NOT VERIFIED | no fixed-seed run executed |

## Complete trace

- **Tool & schema.** `src/farmbench/tools/registry/machinery-repair.ts#repairStructureToolEntries` (line 742) selects `repair_structure` from `repairToolEntries`. Reads `structureId`/`structure_id`, `conditionGain`; `numArg` bounds `conditionGain` with `STRUCTURE_REPAIR_MAX_CONDITION_GAIN_PCT` (single claim cannot jump to full condition).
- **Availability predicate.** Requires `structure.constructReady === true`, a completed `operation === 'construct'` work order with `effectData.kind === 'construct_structure'`, the bound loader machine delivered/grounded/inservice and catalog `construct` capability. `start_work_order` with `operation: 'construct', structureId` builds that effect (`registry-work-orders.ts` line 886); completion sets `constructReady`/`lastConstructWorkOrderId` via `infrastructure-assets.ts#applyStructureRepairFromWorkOrder`. A protected structure built by `build_protected_structure` starts at condition 100 without `constructReady`, so a damaged one must take the documented two-step construct+activate path before `repair_structure` — the tool description says so explicitly.
- **Engine write.** `repairedCondition = min(100, condition + boundedGain)`; cost from `assetFullConditionValueCents(structure) × gainApplied / 100` (never from the written-down resale, so no NAV mint); `stormDamagePct` is cleared to 0 only when `repairedCondition >= 100`, otherwise scaled by remaining loss. `floodProtected` is dropped when repaired below 100. `applyStructureConditionWrite` recomputes resale from the stable basis.
- **Ledger.** One `repairs`/`cash` posting; `clearLinkedStorageFailure` runs at full condition. A second claim in the same tick sees `constructReady:false` → `PRECONDITION_FAILED`, so it cannot mint condition or erase damage twice.
- **Controller fault is separate.** `serviceGreenhouseClimate` (stage 6) is the greenhouse's controller repair with its own `lastServiceOrdinal` guard; structure repair does not clear a controller fault and vice versa.
- **Observation.** `get_protected_structure_status` publishes installed structures and `PROTECTED_STRUCTURES`; the repair result returns `condition` and `costCents`.

## Entity-specific checks

- Repair restores condition and clears storm damage only at full condition. **PASS (source).**
- Parts and labour post once; a second claim cannot mint condition. **PASS (source).**
- A faulted/damaged greenhouse can reach repair (construct work order → activate → `repair_structure`; controller fault → `action=service`). **PASS (source).**

## Findings

No stage-specific finding. Historical lead GH-07 (protected-structure repair parity) is source-verified resolved via `repairStructureToolEntries`.

Back to the [pack index](README.md).
