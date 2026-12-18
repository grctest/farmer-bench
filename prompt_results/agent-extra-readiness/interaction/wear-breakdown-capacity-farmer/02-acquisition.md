# Stage 2 — Acquisition

**Question.** `buy_machine` promises extra slots; does capacity actually rise and
stay bound to that machine?

**Docs consulted.** `lat.md/machinery-labor.md#Acquisition and auctions`
("buying promises slots; lay-up signals seasonal removal"; "buyMachine ... move
ownership"; delivery lead times), `lat.md/scheduler.md#Capacity`
("machines from the delivered, serviceable fleet ... DEFAULT_CAPACITY_RESOURCES is a
floor/fallback, never a phantom slot"), `lat.md/scheduler.md#Economy, information and
capacity` ("buying kit ... immediately raises what dispatch and reporting both see"),
`lat.md/tool-catalog.md#Tool catalog#Machinery and labor`.

## What works (source-verified)

- `buy_machine` is registered at order 44 in
  `src/farmbench/tools/registry/machinery.ts#machineryToolEntries`. Its handler
  (lines 837–1263) resolves a catalog row, applies `equipmentLeadTimeDays`, checks
  tier/cash/horizon, mints a machine id from `nextMachineId` (never a caller id),
  sets `condition: 100` (new) or `USED_MACHINE_CONDITION` (used, 58),
  `engineHours: 0/2000`, `fullConditionValueCents`, and delivery stamps
  `availableYearIndex`/`availableDay` when lead time > 0. It posts a real
  `equipment` debit / `cash` credit (lines 1250–1263). Live caller chain: registry →
  dispatcher → `buy_machine.invoke` → `applyEffects#post` → `ledger.ts#postLedgerEntry`.
- The slot is bound to the machine record, not to a caller-supplied count.
  `src/farmbench/engine/scheduler/capacity.ts#capacityResourcesForState` (lines
  372–398) builds `serviceable` from `state.machinery.machines`, excluding yard-only
  implements when a catalog is supplied, machines with `condition <= 0`,
  `outOfService`, `machineLaidUpForYear`, and undelivered units
  (`machineDelivered`). `machines = serviceable.length - grounded`.
  `DEFAULT_CAPACITY_RESOURCES` is used only when the fleet is empty (line 392–394),
  so buying a delivered machine immediately raises the count; buying lead-time kit
  does not until its delivery day. Live caller chain:
  `tools/registry/scheduler.ts#get_action_capacity` →
  `capacity.ts#capacityResourcesForState`; `engine/scheduler/index.ts#runScheduler`
  → same helper; `capacity.ts#capacityTruthView` → same helper.
- Delivery is observable: `get_machinery_status` publishes `delivered`,
  `availableDay`, `leadTimeDays` (status handler lines 712–718), and
  `machinery-system.ts#applyDeliveryNotices` emits a once-keyed `MACHINE_DELIVERED`
  notice on the availability ordinal (line 686–687). Used kit is immediately
  serviceable; new large kit queues.

## What is broken or missing for the agent

- No acquisition-specific functional defect was found: the machine id is
  state-minted, the purchase posts cash, and the slot follows the delivered,
  serviceable record.
- The slot gained by a purchase is still not attributed back to the machine on the
  capacity surface (the same F2 gap as stage 1): `get_action_capacity.machines`
  rises, but there is no `addedByMachineId` or per-machine slot line. The agent can
  infer it only by diffing `get_machinery_status`.
- `buy_machine` refuses a lead time that cannot clear the single benchmark year
  (`LEAD_TIME_EXCEEDS_HORIZON`, lines 970–984), which is correct for a 365-day run
  but means a late-season "capacity purchase" is a dead end by design, not a bug.

## How to fix

- The F2 fix in stage 1 (`excludedMachines` + per-machine slot arithmetic on
  `get_action_capacity`/`CapacityTruthView`) also gives the acquisition delta an
  observable cause. No separate acquisition fix is required.

**Verdict for this stage:** WORKING. Purchase posts cost; a slot rises on delivery
and stays bound to the delivered, serviceable machine id.
