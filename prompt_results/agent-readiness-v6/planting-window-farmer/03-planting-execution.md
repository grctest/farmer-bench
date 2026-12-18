# Stage 3 — Planting execution

**Stage verdict: Partially functional.** Bound-versus-queued seed consumption,
idempotency, rejection rollback and activation gates are correctly wired. One
Medium finding (F28-02): no intended planting day is persisted, so the stand's
`plantingDay` and both timing penalties are keyed to the scheduler completion day.
**Evidence class: source-verified**; no runtime probe.

## Public surface and schema

| Item | Value | Source |
|---|---|---|
| Tool / action | `plant_field` / `plant`, domain `field_work`, phase `*` | `src/farmbench/tools/registry/field-work.ts#fieldWorkToolEntries`, order 11 |
| Schema | Hand-written `schemaWithExtraArgs('plant_field', 'field_work', ZONE_SCOPE_PROPERTIES)`; accepts `fieldId`/`field_id`, `seed_units`/`seedUnits`, `machine_id`/`machineId`, `operator`/`operator_id`/`operatorId`, `replant`, `trafficOverride`, `zoneId`/`zones[]` | `field-work.ts:298-302`; `registry.ts#validationSchemaFor` for dispatch |
| Handler | `field-work.ts:303-364` → `registry-work-order-planting.ts#createPlantingWorkOrder` | Source-verified |

The handler first enforces two preconditions before any work order is built:
perennial-block occupancy (`BLOCK_FIELD_OCCUPIED` → `remove_perennial_block`) and
residual carryover plant-back (`PLANT_BACK_RESIDUE` → `advance_one_day`)
(`field-work.ts:309-360`).

## Work-order lifecycle (proposed / queued / active)

| State | How reached | Source |
|---|---|---|
| proposed | `createOperationWorkOrder` builds it, then `maybeActivateCropWorkOrder(..., { requireRunnable: true })` immediately activates or queues it — **no charged proposal is left** | `registry-work-order-planting.ts:1594-1597,1661-1663`; `registry-work-orders.ts#activateCropWorkOrderCore:2650-2687` |
| active | `activateOperationWorkOrder` with computed `machineCapabilityVerdict`; operator qualification and machine/implement capability enforced | `registry-work-order-activation.ts#activateOperationWorkOrder`, `scheduler/machine-capability.ts#machineCapabilityVerdict` |
| queued | Pure capacity failure → `queueWorkOrder(order, 'phase_capacity')` with `QUEUED` + activation hint; capability failures (`IMPLEMENT_INCOMPATIBLE`, `NO_CAPABLE_EQUIPMENT`, `CROP_SCOPE_MISMATCH`) are refused outright, not queued | `registry-work-orders.ts:2729-2783` |
| resume | `activate_work_order` / `resume_work_order` re-check availability and qualification; paused orders have `ResumeConditions` closed set | `scheduler/carry-over.ts#autoResumeDecision`, `scheduler.ts#schedulerToolEntries` |

## Seed consumption — bound vs queued

- At booking, seed is consumed **only when `isBoundWorkOrder(result)` is true**
  (`registry-work-order-planting.ts:1664-1682`). A `QUEUED` order keeps seed in
  inventory, so an auto-cancelled queue cannot strand a deducted lot.
- After consumption/expense, `markPlantingSeedSettled` stamps
  `effectData.seedSettled = true` (`:1712`, `:1736`, `:2260`), so the scheduler's
  bind-time pass (`scheduler/index.ts:1441-1444` checks `seedSettlementRequired && !seedSettled`) does not charge twice.
- `consumeSeedInventoryForPlantOrder` (`input-market.ts`) refuses a second call
  for the same `workOrderId` with `ALREADY_CONSUMED`, via the persisted
  `extendedSystems.inputMarketSeedConsumption.workOrderIds` marker.
- When a queued order first binds, the scheduler consumes seed and posts one
  balanced `seed`/`inventory|cash` expense (`scheduler/index.ts:1448-1494`), or
  emits `SEED_INVENTORY_SHORTFALL` with `order_input` and leaves it queued.

**Result: no double charge, and no booked-but-unexecutable charge was found**
(source-verified).

## Intended planting day — F28-02

- `WorkOrderEffectData` for `plant_crop` has **no intended-day field**
  (`scheduler/work-orders.ts:155-195`: only `cropId`, `seedUnits`, `seedUnit`,
  population/seed terms, `replant`, `finalPlantingOverride`, etc.).
- `applyPlantCompletion` sets `plantingDay: completedClock.day` on the stand
  (`crop-completion.ts:1070,1128`) and computes `plantingJanDay =
  janDayOfYearFromRunDay(completedClock.day)` for both `plantingFitness`
  (`:840-855`) and `finalPlantingCoverage` (`:862-868`).
- Therefore a booking made inside the optimum window that remains `QUEUED` until
  a later day is priced with the later completion day, and the stand's persisted
  `plantingDay` reflects completion, not the day the agent chose. This diverges
  from the documented "intended planting day" persistence (`scheduler.md#Carry-over and resume`,
  prompt stage 3). It is a material agent-friction/timing-accounting gap for a
  calendar-focused persona; see F28-02.

## Rejection rollback

- Invalid request shapes, capability failures and crop-scope mismatch remove the
  just-created proposal from state before returning
  (`registry-work-orders.ts:2704-2716, 2741-2767`), so no rejected order strands
  cash/seed. Seed is consumed only on the success path *after* all gates pass.
- The `finalPlantingOverride` argument is rejected with `VALIDATION_ERROR`
  and never stored (`registry-work-order-planting.ts:1334-1345` and zoned
  duplicate `:1825-1831`) — **prior V28-01 is resolved** (see verification.md).
- Reserve defense-in-depth drift remains: `WorkOrderEffectData.finalPlantingOverride`
  and `crop-completion.ts:860-868` still read it; tracked as F28-05.

## Gate assessment

| Gate | Result | Evidence |
|---|---|---|
| Exposed | Pass — one `plant_field` entry, correct phase/domain, schema admits the documented arguments | `field-work.ts:287-366` |
| Reachable | Pass — no hidden state; auto-bind or explicit machine+operator; seed from inventory with `order_input` recovery | Tool description, `maybeActivateCropWorkOrder` |
| Executed | Pass — real handler, scheduler binds qualified resources, completion mutates crop state | Symbols above |
| Effective | Pass — stand created with population/seed-quality/fitness; seed debited once | `crop-completion.ts#applyPlantCompletion` |
| Observable/recoverable | Pass — `QUEUED` + `activate_work_order`, `SEED_INVENTORY_SHORTFALL` + `order_input`, `PLANT_BACK_RESIDUE` + `advance_one_day` | Handlers |
| Settled/durable | Pass — seed expense ledger-balanced once; `seedSettled` marker survives replay | `scheduler/index.ts`, `input-market.ts` |
| Repeatable/economical | **Partial** — repeat cycle works, guard paths fail safely, but intended-day divergence (F28-02) | Source-verified |

## Material claims

- **source-verified**: bound/queued seed rules, idempotency marker, activation parity, rejection rollback, completion-day keying.
- **not re-probed**: no dispatcher call executed; no claim that a specific seed's queued order actually completed late.
