# Stage 9 — Interaction with the crop enterprise it serves

**Verdict: Partially functional.** The till-to-field loop is real: residue, compaction, weed seedbank, lime incorporation and failed-stand removal are written; no-till refuses the order and replanting over a cleared failed stand is permitted. But the magnitude ignores the plow's condition and there is no depth/pass setting, so a condition-60 plow changes soil exactly like a condition-90 plow.

## Evidence matrix

| Material claim | Source symbol / location | Evidence class | Gate | Result |
|---|---|---|---|---|
| `till` order reaches `applyFieldOperationCompletion` | `scheduler/index.ts` completion wiring; `crop-operations.ts#applyFieldOperationCompletion:1000-1044` | source-verified | Executed | Pass |
| Residue incorporation changes persisted field state | `crop-operations.ts:1162-1168` (`residueKgHa × policy.residueRetention`), `:1125` (failed stand ×0.6) | source-verified | Effective | Pass |
| Compaction relief/smear changes persisted field state | `crop-operations.ts:1095-1105,1128,1168` | source-verified | Effective | Pass |
| Clearing a failed stand removes it and permits replant | `crop-operations.ts:1121-1143`; `registry-work-order-planting.ts:463-464` (`failedStand`), `crop-completion.ts:451-455` | source-verified | Effective | Pass |
| No-till field refuses `till` (not silent accept) | `registry-work-orders.ts:203-213`; `tillage-policy.ts:74-103`; `invariants-extra.ts:1443` | source-verified | Executed | Pass |
| Residue/compaction reach field history and scoring | `field-history.ts#rotationPenaltyForFieldZone`, `scoring.ts#environmentalQualityBreakdown` (soil compaction bucket) | source-verified | Settled | Pass |
| Condition-60 plow changes soil more slowly than condition-90 | `crop-operations.ts:1091-1181` (no condition input); `scheduler/index.ts:598-602` (power unit only) | source-verified | Effective | **Fail (CP12-003)** |
| Depth / pass count changes incorporation | none found (`crop-operations.ts:1091-1181`) | source-verified | Effective | **Fail (CP12-004)** |

## Full trace

- **Public tool/action + schema.** `start_work_order({operation:'till', fieldId, trafficOverride?, zones?})`, `activate_work_order({machineId, operatorId, attachmentId?})`, `set_tillage_system` (declares field policy), `plant_field`/`start_work_order` for replant. Schemas from `input-schema-fallbacks.json` keys `start_work_order`, `activate_work_order`.
- **Registration/availability predicate.** No-till refusal occurs at creation (`createOperationWorkOrder`), not only at completion; the invariant hub re-asserts `assertTillageSystem` on every validated state (`invariants-extra.ts:1443`), so a forged order cannot bypass it.
- **Dispatcher path.** Standard; no caller label can override field tillage policy — `tillageSystemForbids` reads `field.tillageSystem` from state.
- **Handler.** `applyFieldOperationCompletion` (`crop-operations.ts:1000`): non-tillage operations return unchanged (`:1035-1044`); till branch derives `machinePhysicsForOrder` + `compactionUplift`, computes wet smear when `soil.saturation > 0.85`, applies `tillagePolicyFor(field)` retention/compaction factors, incorporates pending lime, clears a `failed` stand when present, and stamps `lastTillageYearIndex/Day`.
- **Engine mutation.** Fields array replaced at `fields[fieldIndex]`; `residueKgHa`, `compaction`, `weedSeedbank`, `phosphorusStratification`, `soil`, `lime`, `cropStand` (on failed stand), `plowRequiredNext` (`:1144-1161`) updated in one write.
- **Scheduler/Night caller.** `runScheduler` progresses the order and calls completion on `done`; agronomy Night pass (`createAgronomySystem`) settles per-tick residue/compaction effects described in `tillage-policy.ts#tillagePolicySettlement:144-168`; residue and compaction also settle without a pass in `standard`.
- **Persisted state + invariants.** Field state in `state/field-state.ts`; `assertStateInvariants` checks field bounds; `assertTillageSystem` forbids no-till till; scored soil quality via `scoring.ts#environmentalQualityBreakdown`.
- **Observation/alert.** `get_field_status`/`buildObservation` expose residue, compaction, stand status, trafficability (`observe-views.ts:1282-1324`); `get_replant_advice` enabling tool appears on stand-failure alerts (`observe-alerts.ts:841-864`).
- **Ledger/NAV settlement.** No direct cash at completion; fuel/wear posted earlier by `postWorkOrderCosts`; soil/stand changes affect crop yield and the soil-quality NAV bucket on settlement. No caller-supplied price touches the soil effect.
- **Evidence class:** source-verified; runtime not re-probed.

## Gaps carried forward
CP12-003, CP12-004. See `findings-and-fixes.md`.
