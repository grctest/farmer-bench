# Stage 8 — Evidence and settlement

Question: does a fixed-seed 365-day year show the reserve constraining dispatch in settled work,
or is reported capacity cosmetic?

**Probe status:** per operator instruction the fixed-seed `--seed 1` dispatcher/script probe was
**skipped**. Runtime behavior was not re-probed; no test command was run. This document therefore
reports the static mutation/settlement chain and explicitly does **not** claim an observed
season result.

## Static chain from reserve to settled work (source-verified)

1. **Reserve → hours.** `scheduler/index.ts#runScheduler:708-716` resolves the daily reserve and
   sets `crewHoursBudget` from `crewSlotsAfterReserves` (the same function the tool uses at
   `registry/scheduler.ts:220-225`). So the reported `availableCrewHours` and the hours dispatch
   may book come from one source.
2. **Hours → work-order progress.** `scheduler/index.ts:824-841, 1193` caps each order's worked
   hours by the remaining reserve-adjusted budget; `work-orders.ts#advanceWorkOrder` advances
   progress, and `applyCropWorkOrderCompletion` (`engine/crop-completion.ts`) folds a completed
   pass into the persisted stand.
3. **Progress → cost and inventory settlement.** `scheduler/index.ts#postWorkOrderCosts` posts
   catalog-aware diesel/wear ledger entries (`lat.md/machinery-labor.md#Fuel and logistics`);
   planting orders consume seed exactly once when first bound (`lat.md/scheduler.md#Work orders:17`);
   completed harvest passes create graded lots priced by `market-sale-paths.ts#settledLotPriceCents`.
4. **Settlement → score.** `engine/ledger.ts` entries feed `finance.cashCents`, and
   `engine/scoring.ts#scoreFarmRun` computes the terminal NAV mark (`lat.md/architecture.md#Run
   lifecycle#Run scoring`, `lat.md/state-model.md#NAV views`). So a reserve-bound order that never
   progresses produces no crop effect, no lot and no revenue — the constraint is physical, not a
   notice.
5. **Truck/machine bounds reach the same loop.** `scheduler/index.ts:833-836, 1257-1262` and
   `:782-788` gate real progress, so truck-slot exhaustion delays a haul and therefore its sale
   settlement. `lat.md/simulation.md#Tick ordering` fixes the system order that carries these
   effects into the same tick.

## What the static trace does and does not prove

- **Proves (source):** the overhead reserve is a real charge against schedulable hours in both the
  activation gate (`registry-work-order-activation.ts:1007-1016`) and the dispatch pass
  (`scheduler/index.ts:708-716`); `DEFAULT_CAPACITY_RESOURCES`, crew, trucks and the reserve are
  state-derived; caps are enforced in the dispatch loop, not just in a readout.
- **Does not prove (not re-probed):** that a particular seed-1 season ends with a visible
  reserve-driven queue in settled work, that `get_action_capacity`'s gross `schedulableCrew` and
  `trucks` fields agree with the number of orders that actually settle in a 1,460-tick run, or
  that the late `CAPACITY_SHORTFALL` queues reconcile to cash/NAV. The prior report in this folder
  reached the same "not runtime-tested" boundary; nothing in this checkout changes it.
- The observable seam remains F1: the report is not a free-slot report, so even correct settled
  work cannot be reconciled from the tool result alone.

## Fix / verification plan (for a later, authorized run)

With a fixed seed and no live provider: call `get_action_capacity` each phase, over-order past
`schedulableCrew` and `trucks`, end all 1,460 ticks with the dispatcher, and record (a) the number
of `phase_capacity` queues, (b) `availableCrewHours` vs worked hours, (c) `CAPACITY_SHORTFALL`
notices, and (d) the resulting lots/ledger/NAV. Until that runs, keep the verdict at
READY-WITH-GAPS and treat the reserve's settlement effect as source-verified but not
runtime-verified.

**Evidence:** source-verified chain only; no runtime probe or tests executed.
