# Stage 3 - Close-out action

Question: can the agent actually winterise and mutate the system state?

## What works

- **source-verified** two agent verbs reach one authority:
  `winterise_irrigation` (`src/farmbench/tools/registry/field-work.ts:493-500`) and
  `manage_water_ops` action `winterise`
  (`src/farmbench/tools/registry/water-operations.ts:34-44`, `257-280`). Both call
  `createWinteriseIrrigationWorkOrder` (`src/farmbench/tools/registry-work-orders.ts:2448-2599`).
- **source-verified** the action refuses dryland with `NO_IRRIGATION_SYSTEM`, refuses a field
  already stamped with `ALREADY_CONTAINED`/`rejectionCode: ALREADY_WINTERISED`, and refuses
  insufficient cash. It creates a real work order (`winterise_irrigation` is in
  `WORK_ORDER_OPERATIONS`, `src/farmbench/engine/scheduler/work-orders.ts:71-101`), posts a
  balanced `utilities`/`cash` ledger entry of `WINTERISATION_COST_CENTS = 6_000`
  (`water-rights.ts:1038`, `registry-work-orders.ts:2526-2542`) and, on the no-machine path,
  completes the order and stamps `winterisedYearIndex`/`winterisedDay` via
  `applyWinteriseCompletion` (`water-rights.ts:1232-1254`).
- **source-verified** the scheduler completion path also stamps: `effectData.kind ===
  'winterise_irrigation'` is dispatched to `applyWinteriseCompletion`
  (`src/farmbench/engine/crop-completion.ts:1772-1773`), and the state invariants force the
  operation/effect pair (`src/farmbench/engine/state/invariants.ts:970-985`).
- **source-verified** the `manage_water_ops` action is advertised in the hand-written schema
  (`schemaWithExtraArgs`, `src/farmbench/tools/registry/schema-extras.ts:17-43`), and
  `servicePivot` now warns when overdue that "pivot_service_does_not_winterise"
  (`src/farmbench/tools/registry/water-operations.ts:215-255`).

## Gaps

- **F1 (Medium, partially resolved):** `servicePivot`
  (`src/farmbench/engine/water-operations.ts:662-724`) still services uniformity only. The
  remediation added a warning (only once overdue, i.e. after day 280) and a `winterise` action to
  `manage_water_ops`, but the obvious pivot verb still does not stamp winterisation. It also costs
  the same 6,000c as winterisation, so an agent can pay the close-out price and remain exposed.
- **W1 (High, new):** the 6,000c fee is posted before the order is made bindable. In
  `createWinteriseIrrigationWorkOrder` the ledger entry is posted at
  `registry-work-orders.ts:2526-2542`, then `maybeActivateCropWorkOrder` runs at `2561-2573`
  (`requireRunnable: false`) only when both `machine_id` and `operator_id` are supplied.
  `activateCropWorkOrderCore` can return `IMPLEMENT_INCOMPATIBLE`/`NO_CAPABLE_EQUIPMENT`
  (`2734-2767`) or `QUEUED` (`2729-2783`). The fee is not refunded, the field is not stamped, and
  a retry passes the `status.winterised` check again and charges another 6,000c. The starting
  fleet has no pivot (`src/farmbench/catalog/data/equipment.json` `starting_fleet`), and the pivot
  is the only equipment with the `winterise_irrigation` capability (`equipment.json:545`), so a
  plausible `machine_id`/`operator_id` pair pays and fails. With only one of the two supplied the
  code completes the order directly and silently ignores the id.
- **W9 (Low, new):** `manage_water_ops` `winterise` without `fieldId` silently targets the first
  un-winterised irrigated field (`registry/water-operations.ts:58-82`), charging 6,000c on a field
  the agent never named.
- The no-machine path completes instantly with no machine or operator hours, while the machine path
  requires a 12,000,000c pivot; the same verb therefore has two very different cost structures.

## Fix

- Move the 6,000c posting after a successful activation, or key it once per field-year (like
  `burstIrrigationRepairOnceKey`) and refund/reuse it when the order never completes. Stamp a
  `winteriseFeeYear` marker so a retry cannot charge twice. Return `chargePosted` and the fee in
  the activation result.
- Have `servicePivot` stamp winterisation when past the frost-risk window (or refuse with a
  redirect to `winterise_irrigation` instead of charging), and echo `winterisation` in every pivot
  result, not only when overdue.
- Require `fieldId` when more than one irrigated field exists, or return the chosen field and the
  reason it was chosen.
