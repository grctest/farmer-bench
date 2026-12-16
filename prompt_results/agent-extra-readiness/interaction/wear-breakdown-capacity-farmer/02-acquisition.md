# Stage 2 - Acquisition

**Verdict:** WORKS-WITH-GAPS
**Evidence:** source-verified; runtime-probed: none.

## What works

- `buy_machine` (`src/farmbench/tools/registry/machinery.ts`) adds a machine to `state.machinery.machines` with a condition, tank and delivery state.
- `capacityResourcesForState` counts only delivered, serviceable, non-grounded, non-laid-up machines (`src/farmbench/engine/scheduler/capacity.ts`, capacity.ts:372-394), so a purchase can raise the ceiling but does not create a slot until the machine is usable.
- Leases persist expiry stamps and are barred from auction
  (`lat.md/machinery-labor.md#Acquisition and auctions`), and auction settlement prices from condition and age.

## What is broken or missing

- A purchased-but-undelivered or just-broken machine still raises `machinery` domain presence and appears in the fleet, while adding zero slots; nothing reconciles "promised slot" against "actual slot" for the agent.
- Acquisition routes (buy/lease/auction) have different delivery semantics, but the capacity readout does not say which route a machine came from.

## Fix

- Record `deliveredTick`/`source` on the machine and publish them in the fleet row; have `buy_machine` return the projected slot delta (0 while undelivered).
