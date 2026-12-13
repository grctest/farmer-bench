# Stage 2 - Acquisition

Prompt stage 2: `buy_machine` promises extra slots; does capacity actually rise
and stay bound to that machine?

## What works

- `buy_machine` (`src/farmbench/tools/registry/machinery.ts:848-1290`) is a real
  purchase: it validates the catalog item, tier and options, refuses duplicates,
  computes price, optionally issues dealer financing, refuses insufficient cash,
  posts an `equipment`/`cash` ledger entry (`1258-1283`) and appends the machine
  through `buyMachine` (`engine/equipment-acquisition.ts:53-80`, call at
  `machinery.ts:1285`).
- `lease_machine` appends a machine too (`machinery.ts:1923`).
- Capacity counts only machines the farm has, delivered, serviceable and not
  laid up - `capacity.ts:391-398`. A new machine therefore adds exactly one
  slot once delivered, and `machineDelivered` is also enforced at dispatch
  (`scheduler/machine-capability.ts:236`) and in truck/parlor reads
  (`capacity.ts:237`, `445`; `dairy-operations.ts:601`).
- New large/specialist kit carries a catalog lead time stamped as
  `availableYearIndex`/`availableDay` (`machinery.ts:1247-1256`); used listings
  deliver immediately. So a queued purchase is visible in the fleet but not in
  capacity until arrival - correct, not silent.
- Slots are a pool, not per-machine identity: dispatch binds any capable free
  machine (`capableMachineIds`, `scheduler/index.ts:1203-1222`) and
  `boundMachineIds` consumes slots per pass (`1249-1258`). "Stays bound to that
  machine" is therefore not a guarantee the engine makes - a machine is bound
  to an order only while that order holds it.

## What is broken or missing

- **WB-01 - the fleet can report a phantom slot.** Sell every machine and
  `capacityResourcesForState` returns `base.machines` (1) instead of 0
  (`capacity.ts:410-413`; `DEFAULT_CAPACITY_RESOURCES` `86-90`), so
  `get_action_capacity` reports `machines: 1, schedulableMachines: 1`
  (`tools/registry/scheduler.ts:199-277`). Dispatch still needs a real machine
  (`capableMachineIds` is empty), so the slot is not usable - but the readout is
  wrong and contradicts the module's own comment (`capacity.ts:405-416`).
- **Undelivered purchases are not explained in capacity.** The machine appears
  in `get_machinery_status` with a delivery date, but `get_action_capacity`
  gives no "1 machine on order" line, so the agent sees capacity unchanged with
  no reason.

## Fix

- Use `machines: serviceable.length - grounded` whenever a state is supplied,
  and keep `base` only for a truly state-less call (WB-01).
- Add `machinesOnOrder` (undelivered) and the next delivery ordinal to the
  capacity readout.
- Keep the pool semantics; if per-machine binding is desired, that is a new
  contract, not a bug fix.
