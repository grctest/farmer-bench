# Findings and fixes

Severity-ranked findings for `prompts/extra-prompts/operations/04-capacity-binding-farmer.md`.
Audit date: 2026-12-29. Evidence classes: `source-verified`,
`runtime-probed` (seed-1 probes in `probes/`), `test-verified`, `docs-verified`,
`reference-artifact`.

## F1 (High) — Cancelling a bound planting order before any field effect strands the seed

**Evidence:** `probes/probe-binding-seed.seed1.ts` scenario B.

```
configure_machine(row_crop_tractor_150 <- planter_8row) -> OK
plant_field(F-001, barley, 3600) -> OK, workOrderStatus: active, seedSettled: true
inventory seed-barley: 3600 -> 0
ledger postings: ["Order input seed-barley", "Crop seed expense barley (zones Z-01,Z-02)"]
cancel_work_order(WO-001, reason: probe-cancel-before-field-effect) -> OK, cancelled
progressPct at cancel: 0
inventory seed-barley after cancel: 0
seedReversedOnCancel: false
```

**Live-caller chain:** `createPlantingWorkOrder`
(`src/farmbench/tools/registry-work-order-planting.ts:1731`) and
`runScheduler` (`src/farmbench/engine/scheduler/index.ts:1465-1530`) call
`consumeSeedInventoryForPlantOrder` (`src/farmbench/engine/input-market.ts:1490`)
and post the `seed`/`inventory` ledger entry at binding. The cancel handler
`cancel_work_order` (`src/farmbench/tools/registry/scheduler.ts:507`) calls only
`cancelWorkOrder` (`src/farmbench/engine/scheduler/work-orders.ts:901`) and
`restoreTransplantBatchAfterAbandonedPlanting`; no path restores the lot or
reverses the posting. Auto-cancel paths (`scheduler/index.ts` ~2377 and ~2425;
`src/farmbench/engine/scheduler/carry-over.ts` ~777; `src/farmbench/engine/automation.ts`
~645) have the same gap.

**Fix:**

1. Add `reverseSeedSettlementForWorkOrder(state, order)` in
   `src/farmbench/engine/input-market.ts` (next to
   `consumeSeedInventoryForPlantOrder`): when
   `order.effectData?.kind === 'plant_crop' && effect.seedSettled === true` and
   `order.progressPct === 0`, restore the consumed lot quantity/value (recorded
   or re-read from the consumption record), post the reversing entry
   (`credit seed`, `debit inventory` or `debit cash` when no lot existed), set
   `seedSettled: false` on the order, and remove `order.id` from
   `state.extendedSystems.inputMarketSeedConsumption.workOrderIds`.
2. Call it from `cancel_work_order` (`registry/scheduler.ts:507`) and from every
   `cancelWorkOrder` call site that can hit a bound order with zero progress
   (`scheduler/index.ts` ~2377, ~2425; `carry-over.ts` ~777).
3. Guard on zero progress (or `order.lastProgressTick === null`) so a partially
   worked order does not get a full refund; document the rule in
   `lat.md/scheduler.md#Work orders`.
4. Add a regression test: bind → cancel at progress 0 → inventory restored, ledger
   balanced, orderId reusable.

## F2 (High) — Unconfigured-implement auto-bind mislabels the queue and points at a no-op recovery tool

**Evidence:** `probes/probe-binding-seed.seed1.ts` scenario A.

```
plant_field(F-001, barley, 3600) -> QUEUED, workOrderStatus: queued,
  queuedReason: phase_capacity, enablingTool: activate_work_order
seed untouched: 3600
activate_work_order(WO-001, row_crop_tractor_150, W-owner, planter_8row)
  -> OK { id: "WO-001", alreadyScheduled: true }  (no binding)
```

**Live-caller chain:**

- `bindRunnableCropWorkOrder`
  (`src/farmbench/tools/registry-work-order-zones.ts:274`) models a
  tractor+implement pairing only for `harvest` and `spray` (~329-470). For
  `plant` it tries bare machines (~500-540): the tractor lacks `plant` and the
  planter fails the `mount: 'tractor'` power check, so every pair fails and the
  order is queued with `queuedReason: 'phase_capacity'` and
  `enablingTool: 'activate_work_order'` (~515-535).
- `activateOperationWorkOrder`
  (`src/farmbench/tools/registry-work-order-activation.ts:223-236`) lists
  `active`, `queued` and `reserved` in the same `argRefusals` branch and returns
  `OK { id, alreadyScheduled: true }`, so the advised tool cannot bind the order.
- The scheduler's `capableMachineIds`
  (`src/farmbench/engine/scheduler/index.ts:1231-1249`) applies the same
  attachment-less verdict and never picks a pair, so the queued order does not
  promote until a machine is configured by another path; the emitted
  `CAPACITY_SHORTFALL` notice (`scheduler/index.ts` ~1385-1415) blames capacity.

**Fix:**

1. In `bindRunnableCropWorkOrder`, mirror the `harvest`/`spray` pairing logic for
   `plant` (tractor + planter with `required_power_hp` and `crop_scope` checks
   from the catalog), or reuse `resolveMachineBinding`/`machineCapabilityVerdict`
   in a small candidate search.
2. If no pairing is capable because of a capability/implement failure (not
   because slots are full), return that verdict
   (`IMPLEMENT_INCOMPATIBLE`/`NO_CAPABLE_EQUIPMENT`, `enablingTool:
   'configure_machine'`) instead of `phase_capacity`/`activate_work_order`.
3. In `activateOperationWorkOrder` (`registry-work-order-activation.ts:223-236`),
   let a `queued` order proceed to activation (it is a valid manual promotion),
   or return a distinct `QUEUED_AWAITING_DISPATCH` with an accurate
   `enablingTool` (`end_phase` or `configure_machine`). At minimum, do not
   report `OK` with `alreadyScheduled: true` for an unbound order.
4. In the scheduler shortfall notice, distinguish "no capable implement" from "no
   free slot" and name `configure_machine` when a capability row is missing.

## F3 (Medium) — `plant_field` drops `attachmentId` on the activation path

**Evidence:** `probes/probe-binding-seed.seed1.ts` scenario D.

```
plant_field({ fieldId: "F-001", cropId: "barley", seedUnits: 3600,
  machine_id: "row_crop_tractor_150", operatorId: "W-owner",
  attachmentId: "planter_8row" })
-> NO_CAPABLE_EQUIPMENT, workOrderStatus: proposed, seed unchanged
ordersAfter: [{ id: "WO-001", status: "proposed", machineId: null }]
```

**Live-caller chain:** `activateCropWorkOrderCore`
(`src/farmbench/tools/registry-work-orders.ts:2829`) reads `machineId` and
`operatorId` from the caller input but calls `activateOperationWorkOrder` with
`{ id, machineId, operatorId }` only (~2900-2910). `resolveMachineBinding`
(`src/farmbench/tools/registry-work-order-activation.ts:1346`) therefore never
sees `attachmentId`; a bare tractor has no `plant` capability and the planter is
not attached, so `machineCapabilityVerdict` returns `NO_CAPABLE_EQUIPMENT`. The
refusal also leaves the `proposed` order in state.

**Fix:** forward the binding keys when activating from
`activateCropWorkOrderCore`:

```ts
const attachmentId = stringArgAny(input, 'attachmentId', 'attachment_id');
const headerId = stringArgAny(input, 'headerId', 'header_id');
activateOperationWorkOrder(
  proposed.state,
  {
    id: order.id,
    machineId,
    operatorId,
    ...(attachmentId.length === 0 ? {} : { attachmentId }),
    ...(headerId.length === 0 ? {} : { headerId }),
  },
  ...,
);
```

Also document the implement requirement in the `plant_field` description in
`src/farmbench/tools/registry/field-work.ts:260`.

## F4 (Medium) — Seed orders underfill at the initial reputation and leave the farm short

**Evidence:** seed-1 dispatcher runs (probes and `04-order-creation.md`):
`order_input({ product: "seed-barley", quantity: 3600 })` → `PARTIAL_FILL`,
`quantity: 3240`, `amountCents: 145800`; then `plant_field(..., seedUnits: 3600)`
→ `INSUFFICIENT_INVENTORY` (`requiredQuantity: 3600, availableQuantity: 3240`)
with no work order created.

**Live-caller chain:** `supplierOrderFill` /
`inputAvailability(stock, requested, supplierStandingFactor)` in
`src/farmbench/engine/input-market.ts` (~165-190, ~680-696) scales fill by the
supplier standing score; a neutral record yields the published 0.9 factor, so a
3600 lb request fills 3240 lb. `requireSeedInventoryForPlantOrder`
(`input-market.ts:1401`) then rejects the plant. Nothing in the tool description
or the response flags that the caller should order `required / fillFactor`
rather than the field requirement.

**Fix:** in the `PARTIAL_FILL` result returned by `order_input`
(`src/farmbench/tools/registry/inputs.ts`), add `requestedQuantity`,
`fillPct`, `shortfall` and a one-line recovery hint (`order_input` the
shortfall); add the reputation-scaled fill note to the tool description; do not
change the fill rule (it is a deliberate economic constraint).

## F5 (Low) — Documented capacity helpers have no live agent/UI caller

**Evidence:** `rg` over `src/` finds `capacityTruthView` and
`governingConstraintForWorkOrder` only in
`src/farmbench/engine/scheduler/capacity.ts` (plus tests), and
`schedulableCrewSlots` only in `public/` barrels, the API manifest and tests.
`lat.md/scheduler.md#Capacity` says "The UI reads the label; it never recomputes
it", but `src/_astro` and `src/_elysia` contain no reference to
`governingConstraint` or `capacityTruthView`.

**Fix:** either expose `capacityTruthView(state, catalog, readout).governingConstraint`
in the work-order observation view (`src/farmbench/engine/observe-views.ts`
~7330-7420) so the agent/UI can read it, or drop the UI claim from
`lat.md/scheduler.md`; deprecate or wire `schedulableCrewSlots` (dispatch uses
`crewSlotsAfterReserves`, `capacity.ts:~740`).

## F6 (Low) — `machineSlots` counts implements and the truck, not parallel passes

**Evidence:** probe `probe-orientation-capacity.seed1.ts` reports
`machineSlots: 10` with `crewSlots: 1`; the 10 serviceable machines are 3
tractors, 3 implements, 2 headers, combine, truck. `capacityResourcesForState`
(`capacity.ts:350`) counts every serviceable machine as one slot.

**Fix:** in the observation `capacity` slice, add
`powerUnits` / `implements` / `truckSlots` breakdown (or rename
`machineSlots` to `serviceableMachines`) so an agent does not read 10 as 10
concurrent passes. This is a readability fix, not an accounting change.

## Confirmed passes (no finding)

- `capacityResourcesForState` and `phaseCapacity` are live, state-derived and
  consistent with the observation and `get_action_capacity`
  (`probe-orientation-capacity.seed1.out`, `parity.observationMatchesDerived: true`).
- `phaseCapacity` really bounds dispatch: with `crew = 1` a second order queues
  (`probe-binding-seed.seed1.ts` scenario C).
- Queueing holds seed (3600 → 3600) and promotion consumes it exactly once
  (scenario C).
- Binding a configured implement consumes seed once and posts a balanced ledger
  entry (scenario B).

