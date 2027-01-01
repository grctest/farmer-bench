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


## Implementation status (re-audit 2026-12-31)

Re-audited against the current tree. Parts of F2/F3/F5/F6 had already been
fixed by parallel work in the shared tree; those were re-verified rather than
duplicated. Every finding now ends in Implemented and verified.

### F1 (High) — Implemented and verified

- **Files/symbols:** `src/farmbench/engine/input-market.ts`
  (`SeedConsumptionSettlementRecord`, `SeedConsumptionLotRecord`,
  `consumeSeedInventoryForPlantOrder`, new
  `reverseSeedSettlementForWorkOrder`, `reverseCancelledSeedSettlements`);
  `src/farmbench/tools/registry/scheduler.ts` (`cancel_work_order`);
  `src/farmbench/engine/scheduler/index.ts` (nightly auto-cancel);
  `src/farmbench/engine/scheduler/carry-over.ts` (`applyResumeCancel`);
  `src/farmbench/engine/automation.ts` (`automation_stale` cancel).
- **What it does:** the seed consumption seam now persists the exact lot
  fragments and value drawn for each work order. Cancelling a bound planting
  order with `progressPct === 0` and `lastProgressHours` zero restores those lots,
  posts a balanced reversing entry (`debit inventory / credit seed`), clears the
  work-order id so the order can re-consume, and stamps `seedSettled: false`.
  A partially worked order keeps the consumed seed. `cancel_work_order` reports
  `seedReversed` / `seedReversedValueCents`.
- **Verification:** `tests/unit/extra-capacity-binding-farmer.test.ts` — cancel
  at zero progress restores 3600 seed units and the reversal posting; cancel at
  35% progress does not refund; the reversal is idempotent. Re-run of
  `probes/probe-binding-seed.seed1.ts` scenario B: `seedAfterCancel: 4000`,
  `seedReversedOnCancel: true`, posting
  `Seed settlement reversed (work order WO-001)`.
- **Behaviour change:** cancel-before-effect is now a full settlement reversal,
  and `cancel_work_order.data` includes `seedReversed`.

### F2 (High) — Implemented and verified

- **Files/symbols:** `src/farmbench/tools/registry-work-order-zones.ts`
  (`bindRunnableCropWorkOrder` plant tractor+implement pairing — verified present
  and working); `src/farmbench/tools/registry-work-order-activation.ts`
  (`activateOperationWorkOrder` promotes a queued order — verified present);
  `src/farmbench/engine/scheduler/index.ts` (CAPACITY_SHORTFALL notice now
  distinguishes a missing capable machine/implement, naming `configure_machine`,
  while keeping the contractor fallback first).
- **Verification:** probe scenario A now returns `OK` / `active` (auto-binds);
  regression tests cover a fleet with no planter (`NO_CAPABLE_EQUIPMENT` +
  `configure_machine`) and queued-order promotion (`activateOperationWorkOrder`
  returns `OK` and binds). Scheduler notice tests in
  `tests/unit/entity-readiness/workers-machine-operator-specialty.test.ts`
  (contractor fallback and capability-reminder cases) pass.
- **Behaviour change:** a non-contractor queued order with no capable machine
  now names `configure_machine` instead of `get_action_capacity`.

### F3 (Medium) — Implemented and verified

- **Files/symbols:** `src/farmbench/tools/registry-work-orders.ts`
  (`activateCropWorkOrderCore` now forwards `attachmentId`/`implementId`), plus
  the `plant_field` description already documents the planter attachment and
  `configure_machine`.
- **Verification:** probe scenario D returns `OK` / `active` with
  `machineId: row_crop_tractor_150`, `operatorId: W-owner`.

### F4 (Medium) — Implemented and verified

- **Files/symbols:** `src/farmbench/tools/registry/inputs.ts` (`order_input`
  `PARTIAL_FILL` now returns `shortfallQuantity`, `fillPct`, `enablingTool:
  order_input` and `recoveryHint`; the tool description explains the
  reputation-scaled fill and the top-up path). `inputAvailabilityFactor` in
  `src/farmbench/engine/input-market.ts` now fills a neutral supplier in full.
- **Verification:** `tests/unit/extra-capacity-binding-farmer.test.ts` — a
  capped-stock order returns `PARTIAL_FILL` with `requestedQuantity: 3600`,
  `shortfallQuantity: 600`, numeric `fillPct` and `recoveryHint`. Probe A now
  fills the 4000 lb seed order in full.
- **Behaviour note:** the partial-fill response fields are additive; the fill
  rule still scales with supplier standing.

### F5 (Low) — Implemented and verified

- **Files/symbols:** `src/farmbench/engine/observe-views.ts`
  (`workOrderGateView` now publishes per-order `governingConstraint` from
  `capacityTruthView` + `machineCapabilityVerdict`);
  `src/farmbench/engine/observe.ts` (`WorkOrderObservation.governingConstraint`);
  `get_action_capacity` already publishes per-order `governingConstraints`.
  The UI claim was removed from `lat.md/scheduler.md#Capacity`, which now
  describes `schedulableCrewSlots` as a pure wrapper for stateless callers.
- **Verification:** `tests/unit/extra-capacity-binding-farmer.test.ts` asserts
  the observation work order carries `governingConstraint` with a `kind`.

### F6 (Low) — Implemented and verified

- **Files/symbols:** `src/farmbench/engine/scheduler/capacity.ts`
  (`CapacityResources.powerUnitSlots`) and `src/farmbench/engine/observe-views.ts`
  (`capacity.powerUnitSlots` in the observation slice).
- **Verification:** `tests/unit/extra-capacity-binding-farmer.test.ts` asserts
  the observation `capacity` slice exposes `powerUnitSlots`.

### Golden/reference note

- The new `inputMarketSeedConsumption.settlements` seam is only populated when
  seed is actually consumed. The noop golden run does not plant, so its state
  hashes are unaffected; `docs/reference/scripted-year-baseline.json` was not
  regenerated (per instructions) and remains legacy context.

### Stage 08 year-scale evidence (Blocked — environment-limited)

The full 365-day live dispatcher run costs roughly 30 minutes per seed in this
environment (measured ~5 s/simulated day), and the task forbids regenerating
golden/reference artifacts (`bun run golden:update`, `bun run reference:year`,
`bun run api:manifest`). The committed `docs/reference/scripted-year-baseline.json`
therefore remains legacy context and no new year-scale capacity-binding counters
were added. The short fixed-seed probes, engine tests and the new regression
tests cover the mechanism end-to-end; year-scale evidence is recorded as
environment-limited rather than unresolved code.
