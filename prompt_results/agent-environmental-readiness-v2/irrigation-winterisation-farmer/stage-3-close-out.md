# Stage 3 - Close-out action: can the agent winterise and mutate state?

## What works (source-verified)

- `winterise_irrigation` (field_work, order 15.15, phase M/A/E) and `manage_water_ops
  action=winterise` both call `createWinteriseIrrigationWorkOrder`
  (`src/farmbench/tools/registry/field-work.ts#fieldWorkToolEntries`,
  `src/farmbench/tools/registry/water-operations.ts`).
- The helper refuses dryland fields (`NO_IRRIGATION_SYSTEM`), already-winterised fields
  (`ALREADY_CONTAINED` with `rejectionCode: ALREADY_WINTERISED`) and insufficient cash
  (`INSUFFICIENT_FUNDS` with `borrow_operating_line`).
- With no machine/operator it creates the order, marks it complete and stamps the field through
  `applyWinteriseCompletion` (`winterisedYearIndex`, `winterisedDay`). With machine+operator it
  activates a real work order whose completion also stamps.
- The fee is 6,000c and the stamp is what the Night burst check reads
  (`src/farmbench/engine/water-rights.ts#WINTERISATION_COST_CENTS`,
  `#applyWinteriseCompletion`).

## What is broken or missing

- **The fee posts before the work is done.** `createWinteriseIrrigationWorkOrder` posts the
  utilities/cash entry immediately after creating the order, then either activates the order or
  completes it. If the activated order is later cancelled, fails to bind resources, or is never
  run, the cash is gone and the field is not winterised; nothing refunds it.
- **The fee is not once-keyed.** After a cancelled order the field is still not winterised, so a
  retry creates a second order and posts the fee again.
- The no-machine path is labour-free while the machine path consumes real resources for the same
  fee - two different economics for one job.
- `servicePivot` costs the same 6,000c but only raises uniformity; it does not winterise (the
  warning mitigates the confusion but the price collision remains).

## How to fix

1. Post the fee at completion (or escrow it and refund on cancellation), keyed to the field and
   crop year.
2. Reject a second winterise order while one is open.
3. Price the direct path with owner hours, or require the work order.
4. Rename or reprice pivot service so it cannot be mistaken for freeze protection.
