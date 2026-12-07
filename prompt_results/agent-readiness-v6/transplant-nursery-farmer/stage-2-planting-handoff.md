# Stage 2 - Planting hand-off

`useTransplantBatch` consumes a real batch into `createPlantingWorkOrder`, which binds resources or queues without silently substituting direct seed.

## Evidence matrix

| Gate | Result | Evidence |
| --- | --- | --- |
| Exposed | pass | `plant_transplants` registered once, order 154, domain `field_work`, phase `M/A/E`, with an explicit `inputSchema` (`fieldId`/`field_id`, `batchId`/`batch_id`, `frostOverride`/`frost_override`; required `batchId`) at `src/farmbench/tools/registry/crop-animal-expansion.ts:884-904`. |
| Reachable | pass | Requires a live batch (`UNKNOWN_ID` otherwise) and goes through `createPlantingWorkOrder`, which owns capacity/queueing (`crop-animal-expansion.ts:909-934`). |
| Executed | pass | If the order queues, the tool returns `PLANTING_NOT_BOUND` with `enablingTool: get_action_capacity` and does not consume the batch (`crop-animal-expansion.ts:935-946`). If bound (`active`/`reserved`), `useTransplantBatch` consumes the batch (`crop-animal-expansion.ts:957-976`). |
| Effective | pass | `seedSource: 'transplant_batch'` is returned and the batch is removed from `batches` (`crop-animal-expansion.ts:1029`; `transplants.ts:420-426`). No direct-seed path is taken. |
| Observable | pass | Response carries `workOrderId`, `workOrderStatus`, `healthPct`, `establishmentFactorPct`, `establishmentBonusPct` (`crop-animal-expansion.ts:1020-1034`). |
| Settled | pass | Batch consumption is idempotent-per-call: once removed it cannot be reused (`transplants.ts:362-365`). Abandoned planting restores the snapshot (`transplants.ts:118-163`). |
| Repeatable | pass | `reservedBatchCount` keeps a snapshot reserved while an order is live (`transplants.ts:268-285`). |

## Full trace

- Public tool / schema: `plant_transplants` (`crop-animal-expansion.ts:886-904`).
- Registration / availability: `cropAnimalExpansionToolEntries` (`crop-animal-expansion.ts:883-1038`).
- Handler: `invoke` at `crop-animal-expansion.ts:905`.
- Engine mutation: `createPlantingWorkOrder` (`src/farmbench/tools/registry-work-order-planting.ts`) then `useTransplantBatch` (`transplants.ts:354`).
- Scheduler / Night caller: work order is bound/queued by the planting scheduler; batch snapshot restored on abandonment (`transplants.ts:118`).
- Persisted state / invariants: `WorkOrderState.effectData.transplantBatchSnapshot` / `transplantCells` (`crop-animal-expansion.ts:929-933`); field markers `transplantBonusPct` / `transplantHealthPct` (invariant range 0..0.05, `invariants-foundation.ts:97-98`).
- Observation / alert: `transplantAlerts` readiness/expiry (`transplants.ts:474-527`).
- Ledger / NAV: no new cash at plant time (`costCents: 0`, `transplants.ts:416`); raising cost was already expensed.
- Source symbol: `src/farmbench/engine/transplants.ts#useTransplantBatch`, `src/farmbench/tools/registry-work-order-planting.ts#createPlantingWorkOrder`.
- Evidence class: source-verified.

## Notes

- The hand-off is live: a consumed batch becomes a real work order, matching the "resolved since audit" note. This is not re-reported as a finding.
- Zone path: when the destination field has zones, the health factor and bonus are copied into `effectData` and the field markers are cleared (`crop-animal-expansion.ts:988-1018`); settlement then reads them from `effectData` (`crop-zone-commit.ts:270-288`).
