# 02 — Acquisition

## Scope

`buy_machine` promises extra slots; does capacity actually rise and stay bound
to that machine?

## Contract (docs)

- `lat.md/machinery-labor.md#Acquisition and auctions`: ownership moves through
  `src/farmbench/engine/equipment-acquisition.ts#buyMachine`; buying kit is
  supposed to raise the serviceable fleet that
  `lat.md/scheduler.md#Capacity` converts into slots.

## Source trace

- `src/farmbench/tools/registry/machinery.ts#machineryToolEntries` —
  `buy_machine` (order ~874) calls
  `src/farmbench/engine/equipment-acquisition.ts#buyMachine`, which appends a
  fleet record to `state.machinery.machines` (with `delivered`, `condition`,
  `fullConditionValueCents`).
- `src/farmbench/engine/scheduler/capacity.ts#capacityResourcesForState` counts
  every delivered, serviceable, non-laid-up machine (minus grounded, minus
  yard-only construct units when a catalog is supplied).

## Runtime evidence (seed 1)

`probes/probe-01-orientation-acquisition.seed1.ts`:

| Step | Tool | Result |
|---|---|---|
| baseline | `get_action_capacity` | `machines: 10`, `schedulableMachines: 10` |
| buy used `row_hoe` | `buy_machine` | `OK`, `machineId: M-1`, `purchaseCostCents: 210000`, `condition: 58`, `delivered: true` |
| after | `get_action_capacity` | `machines: 11`, `schedulableMachines: 11` |
| after | `get_observation` | `capacity.machineSlots: 11`, `totalMachines: 11`, new row `M-1 condition 58 available true` |

The purchase also shows correctly in `get_machinery_status` (the last fleet row
is `M-1` / `row_hoe`, `condition 58`).

## What works

- A purchase immediately adds a real, serviceable machine to the fleet and the
  slot count rises 10 → 11 through both `get_action_capacity` and
  `get_observation`. Capacity is bound to the unit (it is the machine record's
  `condition`/`outOfService`/`laidUp` state that gates the slot).

## Notes

- The capacity increase is **not** permanent: the new unit is exposed to the
  same day-1 automatic lay-up as the rest of the fleet (see 05-lay-up). On seed
  1, by day 2 morning every unit — bought or owned — is laid up and capacity is
  0 (probe-03). "Stays bound" is only true until the first Night pass.
- `buy_machine` is not audited beyond its slot effect here (auction pricing is
  out of scope per the prompt guardrails).

## Status

- Evidence class: `source-verified` + `runtime-probed` (seed 1)
- Outcome: acquisition raises slots as documented (pre-lay-up)
