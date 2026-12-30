# 7. Repair and parts.

## Scope

`repair_structure` must restore condition and clear `stormDamagePct` only when condition reaches full. Verify `src/farmbench/tools/registry/machinery-repair.ts#repairStructureToolEntries` exposes the barn and shed with matching provider-visible schemas, that partial repairs reduce damage proportionally rather than granting a free full reset, and that parts and labour post to the ledger once.

## Evidence matrix

| Claim | Source | Evidence class | Result |
|---|---|---|---|
| `repair_structure` is registered once | `repairToolEntries` entry at `machinery-repair.ts:502`, spread into `machineryToolEntries` (`registry/machinery.ts:1729`) | source-verified | Passes |
| `repairStructureToolEntries` is the prompt's cited anchor | `machinery-repair.ts:742`, a filtered slice | source-verified | **Helper is not the registration path**: zero production callers, only tests (`tests/unit/entity-readiness/equipment-greenhouse.test.ts`). No defect in behaviour; the anchor is a test seam |
| Provider-visible schema admits the handler's args | Generated fallback schema (`tools/registry.ts:fallbackInputSchema`) + `handlerArgSurfaceFor('repair_structure')` from `input-schema-fallbacks.json` → `structure_id`, `conditionGain`, `action`; `validateToolArgs` accepted both `structureId` and `structure_id` | source-verified + in-process source evaluation | Passes |
| Caller cannot exceed 25 points per call | `STRUCTURE_REPAIR_MAX_CONDITION_GAIN_PCT = 25` (`machinery-repair.ts:48`), `boundedGain = min(conditionGain, 25)` | source-verified | Passes |
| Cost is resale-proportional from a stable basis | `basis = assetFullConditionValueCents(structure)`; `costCents = round(basis * gainApplied / 100)`; ledger `repairs` debit / `cash` credit | source-verified + in-process source evaluation | Passes; 25 pts on the opening barn cost 892 857c |
| Partial repair reduces storm damage proportionally | `stormDamagePct = round(old * (100 - repairedCondition) / (100 - conditionBefore))`; full condition → 0 | source-verified + in-process source evaluation | Passes; 40 → 26 after 30 → 55 (BMS-12 asserts 29 after a +20 repair) |
| Storm damage cleared only at full condition | `repairedCondition >= 100 ? 0 : proportional` | source-verified | Passes |
| Second claim in the same tick cannot mint | `repair_structure` sets `constructReady: false`; the next call returns `PRECONDITION_FAILED` | source-verified + in-process source evaluation | Passes |
| Precondition: completed construct work order + loader | `repair_structure` requires `status === 'complete'`, `operation === 'construct'`, `effectData.kind === 'construct_structure'`, `structure.lastConstructWorkOrderId`, a delivered, grounded-checked, non-laid-up machine with `construct` capability | source-verified + in-process source evaluation | Passes; returns `PRECONDITION_FAILED` with `enablingTool: start_work_order`, `followUpTool: activate_work_order` |
| Cost once per claim | single `applyEffects` post inside the handler; no Night re-charge | source-verified | Passes |
| Full repair clears linked storage failure | `clearLinkedStorageFailure(posted, structure, clock)` | source-verified | Passes |

## Reachability caveat (F-BMS-02)

`repair_structure` requires a `construct` work order completed on the same structure. Only `skid_loader*` (and specialist `tmr_mixer` / `milking_parlor` / `bulk_tank` rows) carry `construct` in `src/farmbench/catalog/data/equipment.json`; the opening fleet has **none**. `applyStructureConstruction` also refuses a second construct gain in the same crop year (`constructYearIndex === clock.yearIndex`). Observed in-process:

- construct order 1: `applied: true`, condition +10, `constructReady: true`
- construct order 2 (same year): `applied: false`
- repair after the order: +25 max, then `constructReady: false`

So in-year restoration is capped at **+35 condition points** and needs a purchased loader (skid_loader 3 000 000c new / 1 575 000c used + bucket 150 000c / 75 000c) before the first repair.

## Status

- Evidence class: `source-verified` + in-process source evaluation + committed-artifact
- Runtime probe: not performed
- Outcome: **partially functional** (repair math correct; reachability throttled)

