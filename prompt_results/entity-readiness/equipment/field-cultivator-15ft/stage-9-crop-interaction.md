# Stage 9 — Interaction with the crop enterprise it serves

**Stage verdict: Partially functional.** The cultivate-to-field loop is real: a completed `till` work order mutates persisted residue, weed seedbank, compaction and lime state through `applyFieldOperationCompletion`, and no-till fields refuse the order. But there is no distinct weed *flush*, no seedbed state, and planting does not consume a prepared-seedbed flag. Runtime not re-probed.

## Persona trace

The agent times a weed flush before planting, expects the prepared seedbed to be visible at planting, expects a no-till field to refuse, and expects a condition-60 cultivator to prepare ground more slowly than one at 90.

### Evidence matrix

| Trace element | Exact source symbol / location | Evidence class | Gate | Result |
|---|---|---|---|---|
| Public tool / action + schema | `start_work_order operation='till'` (`scheduler.ts:269-287`); `set_tillage_system` (`field-work.ts:1125-1145`); `get_field_status` (`observability.ts:290-319`) exposes `residueKgHa`, `weedSeedbank`, `compaction`, `tillageSystem`, `lastTillage*` | source-verified | Exposed / Observable | Pass |
| Registration / availability predicate | `schedulerToolEntries` + `fieldWorkToolEntries` once (`tools/registry.ts:133-134`); no-till refusal predicate `tillageSystemForbids(field,'till')` (`registry-work-orders.ts:203-213`) | source-verified | Reachable | Pass |
| Handler | `applyFieldOperationCompletion` (`crop-operations.ts:1000-1181`), till branch `:1091-1181` | source-verified | Executed | Pass |
| Engine mutation | till branch writes `residueKgHa *= policy.residueRetention` (`:1164`), `weedSeedbank *= 0.9` (`:1166`), `compaction` relief (`:1094-1105,1168`), `phosphorusStratification *=0.7`, soil organic matter bump (`:1109-1120`), `lastTillageYearIndex/Day` (`:1169-1170`), failed-stand clearing (`:1121-1143`), pending-lime incorporation (`:1106-1119,1171-1178`) | source-verified | Effective | Pass (soil/weed) / Fail (FC-02) |
| Scheduler / Night caller | `createSchedulerSystem.run` (`:1611-1629`) applies completion once per completed order; zone-committable ops skip whole-field completion in realism (`isZoneCommittableOp`, `:1616-1622`) | source-verified | Executed | Pass |
| Persisted state + invariants | `FieldState` fields `lastTillageYearIndex/Day`, `compaction`, `residueKgHa`, `weedSeedbank`, `tillageSystem` (`state/field-state.ts`); tracked by `assertStateInvariants` field sweeps | source-verified | Settled | Pass |
| Observation / alert | `get_field_status.weedSeedbank`/`residueKgHa` (`observability.ts:306, ...`); no `seedbedPrepared` readout anywhere | source-verified | Observable | Fail (FC-02, FC-09) |
| Ledger / NAV settlement | till completion posts no direct cash; `plantingSeedbedFactor` at planting reads `field.soil.saturation`, depth, population, downforce (`crop-interventions.ts:46-76`; call site `crop-completion.ts:587-592`) — **not** `lastTillageDay`, residue, compaction or a seedbed flag | source-verified | Settled | Fail (FC-09) |
| Exact no-till truth | `TILLAGE_FORBIDDEN_OPERATIONS.no_till=['till','plow']`, `strip_till=['till','plow']` (`tillage-policy.ts:75-83`); reason `NO_TILL_FORBIDS_TILL` (`tillageConflictReason`, `:86-95`) | source-verified | Effective | Pass |

## Full trace

1. **Public tool/action + schema**: till orders and tillage-system reads are exposed; moisture/weed/residue are observable.
2. **Registration/availability**: no-till refusal is evaluated at order creation before any state mutation.
3. **Handler → engine mutation**: `applyFieldOperationCompletion` is the single consume site; the change is persisted to `state.fields`, not a labelled no-op.
4. **Scheduler/Night caller**: completion fires on the completed tick; no double application on zoned realism orders.
5. **Persisted state/invariants**: residue/weed/compaction/timestamps persist across ticks and years.
6. **Observation/alert**: weed pressure is readable, but there is no seedbed quality channel; "timed flush before planting" is represented only as a one-time ×0.9 seedbank reduction.
7. **Ledger/NAV**: no seedbed NAV bucket; the benefit is indirect through soil state and later crop stress, which settlement does not tie back to the till pass.
8. **Evidence class**: all `source-verified`.

## Gate assessment

Exposed/Reachable/Executed/Effective(soil)/Settled Pass; **Effective(seedbed) Fail** (FC-02/FC-09); Observable Fail (FC-09); Repeatable not verifiable. Condition 60 vs 90 differences arise only from `machineWorkRateFactor` when the cultivator itself is the bound machine (FC-14).
