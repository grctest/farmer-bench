# Gate 7 — Recoverable at real cost (corn)

Run identity: seed `1`, ruleset `standard`, canonical opening, observability `full`,
livestock detail `herd`, perturbation `baseline`, difficulty `standard`, stance
`pragmatist`, 365-day horizon. No runtime probe was authorized.

**Gate verdict: PASS (source-verified), with a residual-damage note.** Every recovery a
corn failure needs is reachable, bounded, charged, and idempotent on replay; recovery
changes the outcome without restoring the pre-failure value.

## Trace tuple

| Element | Corn evidence |
|---|---|
| Public tool/action and schema | `plant_field` with `replant: true`; `spray_field`; `fertilise_field`; `irrigate_field`; `manage_storage` (`dry`, `dry_batch`, `aerate`, `prep_bin`, `bait`, `move`); `haul_load`; `donate`; refusal disposal via the outlet path; `activate_work_order`/`resume_work_order`. |
| Registration and availability predicate | Field work `M/A/E`; replant admitted only when the stand is `failed` or `replantRecommended` (`src/farmbench/engine/crop-completion.ts`, lines 794–804; `src/farmbench/tools/registry-work-order-planting.ts`, lines 841–855). |
| Handler | `createPlantingWorkOrder`; spray/fertilizer creators; storage action handlers. |
| Engine mutation | New stand via `applyPlantCompletion`; spray effects via `src/farmbench/engine/crop-operations.ts#applySprayWorkOrder`; drying via `src/farmbench/engine/drying.ts#dryGrainLot`; aeration via `withAerationMetadata`; pest bait via `src/farmbench/engine/storage-logistics.ts#baitStoragePests`; disposal via `src/farmbench/engine/food-safety.ts#disposeRefusedLot`. |
| Scheduler/Night caller | `createSchedulerSystem` for field work; storage handlers synchronous; Night applies drying/aging after the action. |
| Persisted state | New stand replaces the failed/thin one; lot moisture/`storageQuality`/`aerationEquilibriumTargetPct` updated; `pestContaminated` cleared by bait; refused lot removed with a posted cost. |
| Observation/alert | Replant advice, spray stop status, storage risk readout, disposal quote. |
| Recovery action | The actions above. |
| Buyer/disposal gate | `effectiveGradeForLot` still reads the residual grade; `disposeRefusedLot` is the only zero-value exit. |
| Ledger/NAV settlement | Seed/spray/fuel/labour debits on the work order; drying fee to `storage`; bait cost to `storage`; disposal `losses` debit / `cash` credit once per lot (`refused-lot-disposal:<lotId>`). |
| Exact source symbol | `src/farmbench/engine/crop-completion.ts#applyPlantCompletion`; `src/farmbench/engine/drying.ts#dryGrainLot`; `src/farmbench/engine/storage-logistics.ts#baitStoragePests`; `src/farmbench/engine/food-safety.ts#disposeRefusedLot`. |
| Evidence class | source-verified. |

## Recovery matrix

| Harm | Paid recovery | Cost source | Once-only guard | Residual damage |
|---|---|---|---|---|
| Failed/thin stand | Replant (`replant: true`) | Seed + work order | New stand replaces the old; old history stays in `fieldHistory` | Replant is later in the season, so remaining GDD and yield potential are lower |
| Disease/insect pressure | Label-compliant spray | Product + fuel + labour | Spray records per order id; label/REI/plant-back gates | `infectionPressure` history and quality loss remain |
| Wet grain | Dry / dry-batch | Propane + fee (`dryerBatchOnceKey`) | `recordFinishedDryingBatch` once key | `storageLossPct` and grade carry forward |
| Warm bin | Aerate | Fan hours/energy | Aeration metadata rewrite | Mycotoxin index can only fall to the equilibrium, never reset below actual moisture |
| Storage pests | Bait/clean | `STORAGE_PEST_BAIT_COST_CENTS` | Structure stamps reset; lot stamps cleared | Pest-year exposure history on the structure is overwritten; the paid cost remains |
| Refused/condemned lot | Disposal | `lotDisposalCostCents` 2,500–50,000¢ | `refused-lot-disposal:<lotId>` | Lot is gone; the cost is not recoverable |

No recovery path restores full pre-failure value for free, and none charges without changing state.
