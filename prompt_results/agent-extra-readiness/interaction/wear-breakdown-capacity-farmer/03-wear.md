# Stage 3 - Wear

Prompt stage 3: after real work through `end_phase`, does `applyMachineWear`
decay condition and does capacity respond before grounding?

## What works

- `applyMachineWear` (`src/farmbench/engine/machinery.ts:301-334`) is live from
  the machinery tick (`engine/machinery-system.ts:504`, `526`). It decays
  condition by `min(5, hours * wearFactor * 0.1 * weatherMultiplier * overload)`,
  accrues engine hours, recomputes resale value and records mud-work hours.
- Its output is persisted in state, so the condition drop is observable through
  `get_machinery_status` (`tools/registry/machinery.ts:655-810`), the
  observation machinery block (`observe-views.ts:2257-2270`) and the asset watch
  (`2075-2130`).
- Capacity consumes condition in two ways:
  - `capacityResourcesForState` counts machines with `condition > 0` and
    subtracts grounded ones (`capacity.ts:391-413`, `152-158`);
  - `machineWorkRateFactor` scales throughput continuously: 1 at >= 70,
    0.8-0.9 in 40..70, 0 below 40 (`machinery.ts:427-434`), used by crop
    completion (`crop-operations.ts:443`), dairy (`dairy-operations.ts:618`),
    the milking-parlor hours (`livestock-tick-helpers.ts:538`) and the asset
    watch.

So the slot count is binary at the grounding threshold (condition < 40), while
the *rate* responds continuously before grounding. That is the honest answer to
"does capacity respond before grounding": slots no, throughput yes.

- Cold and mud multiply wear (`machinery-system.ts:379-457`,
  `machinery.ts:301-334`), and a header or tillage implement takes its own
  wear/break curve rather than the tractor's (`machinery-system.ts:458-490`).

## What is broken or missing

- **Wear itself posts no ledger cost.** Condition decay only recomputes
  `resaleValueCents`; there is no depreciation expense entry
  (`machinery.ts:301-334`). Scored NAV falls with resale value, but book equity
  from the ledger does not - the fleet is effectively marked to market outside
  the books. If that is intended, it should be stated; if not, the depreciation
  is an unposted loss.
- **No wear notice or enabling tool per machine.** The agent sees condition in
  status/observation, but there is no threshold alert tied to
  `machineWorkRateFactor < 1` other than the asset watch's `degraded` label.

## Fix

- Decide and document the accounting: either post a depreciation expense for
  the resale-value delta at each wear write (with a once-per-tick key), or
  document that machinery is marked to market and excluded from book equity.
- Add a `machineWorkRateFactor < 1` alert with `repair_machine` as the enabling
  tool (the asset watch already computes the label; promote it to an alert).
