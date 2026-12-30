# 05 — Lay-up

## Scope

In a freezing season, does `MACHINE_LAY_UP_NOTICE` and its cost post at all in
a standard season?

## Contract (docs)

- `lat.md/machinery-labor.md#Acquisition and auctions`: `MACHINE_LAY_UP_NOTICE`
  signals seasonal lay-up; the public `lay_up_machine` tool sets
  `layUpRequested` and lays machines up in `standard` runs via the shared Night
  pass.
- `lat.md/machinery-labor.md#Machinery wear`: laying up is a separate
  winterisation authority; `MACHINE_LAY_UP_COST_CENTS` is 8,500.

## Source trace

- `src/farmbench/engine/machinery-system.ts#MACHINE_LAY_UP_COST_CENTS` (L2513,
  8_500) and `#MACHINE_LAY_UP_NOTICE` (L2516, `MACHINE_LAID_UP`).
- Live caller: `src/farmbench/engine/machinery-system.ts#createMachinerySystem`
  (L729) → `applyMachineLayUp` (L2599), executed every Night.
- `applyMachineLayUp` computes `freezing = isFreezingSeason(clock.day)` —
  **calendar-only** (day ≤ 45 or ≥ 330) — and when `freezing` is true lays up
  every idle, serviceable machine that fits a covered shed, posting 8,500c
  repairs/cash and a `MACHINE_LAID_UP` notice.
- Tool caller: `src/farmbench/tools/registry/machinery-logistics.ts`
  `lay_up_machine` (order ~72.8) and `unlay_machine` (L1763) post the same
  price.
- `src/farmbench/engine/scheduler/capacity.ts#capacityResourcesForState`
  excludes any machine with `machineLaidUpForYear(machine, clock.yearIndex)` —
  which is `laidUp === true && layUpYearIndex === yearIndex`
  (`machinery.ts#machineLaidUpForYear` L779). `layUpThroughYearIndex` is **not**
  consulted by capacity.

## Runtime evidence (seed 1)

`probes/probe-03-layup.seed1.ts`:

- Before: `get_action_capacity` → `machines: 10`, `schedulableMachines: 10`;
  `get_machinery_status` says `freezing: false` (temperature-basis).
- Three `end_phase` (to run the day-1 Night pass) →
  - **10 `MACHINE_LAID_UP` notices** (one per machine, each "8500 cents storage prep")
  - **10 ledger postings** `Winter lay-up <machineId>` debit `repairs` 8,500 /
    credit `cash` 8,500 → 85,000 cents total (repairs debit total 86,593 incl.
    the 1,593 upkeep reserve)
  - `laidUpCount: 10`
  - **`get_action_capacity` → `machines: 0`, `schedulableMachines: 0`**
  - cash 10,000,000 → 9,859,347
- `unlay_machine` issued at that point returns `PHASE_NOT_ALLOWED`
  (`phase: 'reflection'`, declared `M/A/E`), so the slot is not recoverable
  until the next interactive phase.

## What works

- In a **standard** season the lay-up notice and its 8,500c cost do post, once
  per machine, on the first freezing Night.
- The cost is deducted from cash and debited to `repairs` — a real finance post,
  not notice-only.

## Critical defect (F1)

Because `applyMachineLayUp` stamps `layUpYearIndex = clock.yearIndex` and
`machineLaidUpForYear` compares equality with the current `yearIndex`, the
day-1 auto lay-up keeps the **entire fleet out of capacity for the rest of
crop year 0** (days 2–365). There is no automatic spring un-lay pass: the agent
must call `unlay_machine` on every unit (another 8,500c each, 85,000c for the
opening 10) to recover slots — and cannot even do that while the session is in
reflection.

This is a benchmark-wide blocker for the "wear-breakdown capacity farmer": a
correct agent that plants on day 1 and then tracks capacity sees it collapse to
zero on day 2 with no seasonal return.

## Additional defects

- **Freeze authority disagree** (F4): the wear pass passes the day's temperature
  into `isFreezingSeason(day, temp)` (`machinery-system.ts` L375), but lay-up
  calls the calendar-only form (`L2603`). On seed 1 day 1 the status reports
  `freezing: false` while all 10 units are laid up.
- **Shed capacity**: default `machine_shed` (3000 sq ft) with
  `SHED_SQ_FT_PER_IMPLEMENT = 200` fits 15 units, so all 10 opening machines are
  laid up; there is no cap-based refusal at this fleet size.
- If no covered shed exists the pass emits `NO_COVERED_SHED` and lays up
  nothing (source-verified path only; not probed).

## Status

- Evidence class: `source-verified` + `runtime-probed` (seed 1)
- Outcome: lay-up fires and charges, but it zeroes fleet capacity for the year
