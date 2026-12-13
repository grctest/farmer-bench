# Gate 10 — Repeatable and economical

A second season must reach a terminal state without harness faults; guard paths
must fail safely; support-cost evidence is separate from economic viability.

**Gate verdict: PARTIAL.** The loop is finite and guards fail closed, but the
automatic lay-up/service economics can repeat every season and degrade the
second-year position without agent intent.

## Repeatability (source-derived)

- Work orders terminate: `advanceWorkOrder` completes at 100% coverage;
  `completeWorkOrder` releases machine/operator; a second season can create new
  orders on the same fleet.
- Failure paths fail closed: unknown machine, insufficient cash, parts
  unavailable, laid-up, grounded, cold start, dry tank, tank full, wrong
  implement all return typed codes without partial writes (checked in
  `configure_machine`, `calibrate_equipment`, `repair_machine`, `refuel`,
  `lay_up_machine`, `machineCapabilityVerdict`).
- No unbounded loop was found: the Night lay-up iterates a finite machine list;
  the maintenance pass iterates finite ids.

## Economics

| Item | Effect | Source |
|---|---|---|
| Opening fleet | 10 machines, condition 55–65, tractors at 3,200/5,800 h | `equipment.json#starting_fleet` |
| Opening cash | 10,000,000c ($100,000) | [[src/farmbench/engine/scenario.ts#buildStartingState]] |
| Standard run opens in calendar winter (day 1 ≤ 45) | Night 1 automatically lays up every idle machine at 8,500c each = 85,000c for the opening fleet | `applyMachineLayUp`, `isFreezingSeason` |
| Every 50 field hours | automatic full-condition service at `2%×value+12,000c` (F1) | `runScheduledMaintenance` |
| Lay-up after draw-out | repeats at 8,500c per Night (F5) | `applyMachineLayUp`, `drawMachineFromLayupToolEntry` |
| Repair quote | proportional to resale and gain; much larger than service at low condition | `machineRepairQuote` |

Support cost (parts, labour, cash) is recorded separately from the economic
result in this table. The economic result is not clearly positive for a
neglect-then-recover strategy because service dominates repair; it is not a
harness fault.

## Evidence

Source-verified. Second-season execution: **not re-probed**.
