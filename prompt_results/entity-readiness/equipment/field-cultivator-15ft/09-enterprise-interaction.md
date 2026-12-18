# Stage 9 — Interaction with the crop enterprise it serves

**Stage verdict: Fully functional**

## Claim under test

The cultivate-to-field loop is a real loop, not a record-only step: a `till` work order flows through `applyFieldOperationCompletion` into persisted seedbed, residue, weed and compaction state before planting; a timed weed flush changes weed pressure; later planting sees the prepared seedbed; a no-till field refuses `till`; a condition-60 cultivator prepares ground more slowly than one at 90. A cultivated-acres counter with no soil/weed/planting consequence would be a core-loop finding — none exists.

## Evidence matrix

| Aspect | Finding | Exact source symbol / file | Evidence class |
|---|---|---|---|
| Till completion writes field state | `applyFieldOperationCompletion` `till` branch writes `residueKgHa`, `soil`, `weedSeedbank`, `compaction`, `deepCompaction`, `rootingDepthCm`, `lastTillageYearIndex/Day`, `seedbedPrepared/Quality/YearIndex` | `src/farmbench/engine/crop-operations.ts#applyFieldOperationCompletion` (~L1833-2039) | source-verified |
| Seedbed quality from depth/passes | `tillPassQuality` and `tillWeedMultiplier` consumed; gauge overdue factor 0.8 | `crop-operations.ts#tillPassQuality`, `#tillWeedMultiplier`, `#CULTIVATOR_DEPTH_SEEDBED_FACTOR` | source-verified |
| Weed-seedbank flush | `weedSeedbank: (field.weedSeedbank ?? .15) * weedMultiplier` persisted | same (~L1982, ~L2021) | source-verified |
| Residue and compaction consequences | `residueRetention`, `compactionRetention`, `compactionAfterPass` wet base, `phosphorusRetention`, lime incorporation | same (~L1837-1905) | source-verified |
| Planting reads seedbed | Planting settlement reads `field.seedbedPrepared/Quality` for the same crop year via `seedbedYearIndex` | `src/farmbench/engine/crop-completion.ts` (seedbed population factor / stand quality) | source-verified |
| No-till refusal | `TILLAGE_SYSTEM_CONFLICT` at creation; `assertTillageSystem` invariant; contractor/conoop also gated | `registry-work-orders.ts` (~L967); `invariants-extra.ts` (~L2237); `tillage-policy.ts` | source-verified |
| Condition-60 slower than 90 | `machineWorkRateFactor(60) ≈ 0.867` vs `machineWorkRateFactor(90)=1`; productive hours × factor → acres → seedbed/weed | `machinery.ts#machineWorkRateFactor`; `scheduler/index.ts` (~L1108-1116); `crop-operations.ts#machinePhysicsForOrder` (~L437) | source-verified |
| Failed-stand clearing | A failed stand is cleared by the till pass (residue 0.6×, roots/residue incorporated) | `crop-operations.ts#applyFieldOperationCompletion` (~L1972-1998) | source-verified |
| Scheduler calls completion | Work-order completion invokes `applyFieldOperationCompletion` with the completed clock | `src/farmbench/engine/scheduler/index.ts` / `work-orders.ts` completion path | source-verified |

## Full trace

- **Public tool / action.** `start_work_order {operation:'till', fieldId, depthCm, passes}`, `activate_work_order`, then Night/advance drives the order to completion; `plant_field` reads the prepared field; `set_tillage_system` changes the field policy.
- **Registration/availability.** Work-order creation (`schedulerToolEntries`), planting (`registry-work-order-planting.ts`), `set_tillage_system` (`fieldWorkToolEntries`); single registrations.
- **Handler → engine mutation.** On completion the `till` branch resolves the bound implement (via `configuredAttachmentId`/`attachmentId`), computes `depthCm`/`passes` from `till_soil` effect, checks gauge calibration, and writes the full field state atomically. No separate "cultivated acres" counter substitutes for soil/weed change.
- **Scheduler/Night.** `createMachinerySystem` wear/calibration hooks and `applyFieldOperationCompletion` run in the Night/settlement path; residue/compaction policy also settles nightly (`tillagePolicySettlement`).
- **Persisted state / invariants.** Field seedbed/weed/residue/compaction state persisted; post-invoke invariants validate field/machine references.
- **Observation.** `get_field_status`/`get_observation` publish field residue, weed pressure, moisture, trafficability, seedbed; `TILLAGE_SYSTEM_CONFLICT → set_tillage_system`.
- **Ledger/NAV.** Seedbed/weed improvements are physical state consumed by later planting/settlement; no direct NAV credit at till time.
- **Recovery.** No-till → `set_tillage_system`; wet/frozen → `end_day`; broken implement → `repair_machine`.

Back to [index](README.md).
