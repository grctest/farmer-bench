# Gate 2 - Immediate and stateful

Whether the first material effect changes persisted implement condition, field
stone load, weed seedbank/stage, crop injury, compaction or liability.

| Trace field | Evidence |
|---|---|
| Public tool/action and schema | `start_work_order` (`operation: weed|stone_pick`, `fieldId`, optional `tool`/`implementId`, `attachmentId`), `activate_work_order` (`id`, `machineId`, `operatorId`, optional `attachmentId`). |
| Registration/availability predicate | `availableToolsForState` machinery domain; activation requires `machineCapabilityVerdict` and an available operator. |
| Handler | `scheduler.ts#schedulerToolEntries` -> `registry-work-orders.ts#createOperationWorkOrder` -> `registry-work-order-activation.ts#activateOperationWorkOrder`. |
| Engine mutation | `crop-operations.ts#applyFieldOperationCompletion`: weed writes `weedSeedbank` via `mechanicalSeedbankAfter`, `sprayDamage` on timing injury, and `weedResistance`; stone writes `stoneLoad: picked`, `compaction`, and trampled `yieldPotentialPerAcre`. |
| Scheduler/Night caller | `scheduler/index.ts#runScheduler` advances the order and calls the completion hook; `machinery-system.ts#createMachinerySystem` applies wear to power unit and working implement. |
| Persisted state | `weedSeedbank`, `sprayDamage`, `weedResistance.factor/mode/sameModeStreak/orderId/machineId/yearIndex/day`, `stoneLoad`, `compaction`, implement `condition`/`engineHours`. |
| Observation/alert | Field status weed stage/hoe injury/stone risk; `WEED_RESISTANCE_STAMPED` and `WEED_PASS_INJURY` notices; `STONE_PICK_POOR_CONDITION` notice; `weedManagementAlerts`. |
| Recovery action | Re-pass, `spray_field`, `repair_machine`, `clean_implement`/`manage_sprayer clean`. |
| Buyer/disposal gate | Downstream harvest lot grade/dockage; NAV soil-quality bucket. |
| Ledger/NAV settlement | Work-order fuel/wear posting; Night weed charge; harvest settlement; `environmentalQualityBreakdown`. |
| Exact source symbol | `src/farmbench/engine/crop-operations.ts#applyFieldOperationCompletion`; `src/farmbench/engine/application-constraints.ts#mechanicalSeedbankAfter`. |
| Evidence class | source-verified |

**Verdict: PASS.**

Concrete before/after (source-derived, whole-field path):

- Weed, small stage, weeder, healthy operator: `seedbank 0.40 ->
  0.40 * (1 - 0.5 * 1) = 0.20`; a `weedResistance` stamp is written with
  `factor = 0` on a first pass; the notice fires only at factor >= 0.2 or when
  caller resistance labels are supplied.
- Weed, late canopy: efficacy factor 0.75 and `injuryPct = 0.06`, so
  `sprayDamage` rises by 0.06 (capped 0.5) and `WEED_PASS_INJURY` names
  `manage_work_windows`.
- Weed, rejected tool (hoe on broadcast or large stage): `mechanicalSeedbankAfter(seedbank, 0, true) =
  min(1, seedbank*1.05 + 0.02)`, `sprayDamage` +0.08/+0.15, stamp still written.
- Stone: `stoneLoad 3 -> 2`, plus `compaction +0.05` on saturated soil and
  `+0.03` on frozen soil (capped at 1), and `yieldPotentialPerAcre * 0.97` on
  planted/emergence/vegetative stands.

The mutation is persisted in `FarmState` and survives the tick. Caveats: the
zone-scoped path applies a simpler effect (F-13-05), and `stone_pick` can reach
this mutation without a stone picker (F-13-04).
