# Best and worst working conditions and assignment.

## Scope

Good conditions are a serviceable machine in good condition, a matched header, adequate fuel above the 5 L reserve, a trafficable field and a qualified, rested operator on a standing duty. Worst conditions are a grounded machine below condition 40, a cold-start or winter lay-up state, mud, a mismatched header, low fuel, low skill or an operator already at capacity. Verify the assignment path reads `SPECIALTY_FOR_OPERATION`, machine condition, weather and worker state before binding, and that assigning under bad conditions is rejected or penalised rather than silently accepted.

## Gate assessment — Reachable

| Stage | Reachability check | Evidence class | Result |
|---|---|---|---|
| 1 | Opening state allows external labour (`allowExternalLabor !== false`); no domain prerequisite on labor tools | source-verified | Pass |
| 2 | Machine capability/qualification gates let a correct agent arrive via public tools | source-verified | Pass |
| 3 | Hire (skill 0.3–2.0, banded wage), assign specialty (minSkill 0.6), pass the paid seeded `equipment_training` exam | source-verified | Pass (costs cash) |
| 4 | `assign_task` available after first hire; `manage_workforce action=roster` care-only | source-verified | Partial |
| 5 | Delegation tools become visible after first hire; foreman role obtainable via `promote_worker` | source-verified | Pass |
| 6 | `pay_payroll` settles `wagesPayableCents`; cash gates on hire/exam | source-verified | Pass |
| 7 | PPE purchasable, filing days fixed; `equipment_training` gate reachable via exam | source-verified | Pass |
| 8 | `coach_worker` requires one reviewed task; performance visible | source-verified | Pass |
| 9 | `schedule_maintenance` only when `machineServiceOverdue`; explicit enabling tool | source-verified | Pass |
| 10 | `refuel`, `unlay_machine`, `manage_work_windows` are public; `COLD_START_REFUSED`/`FUEL_EMPTY` point at them | source-verified | Pass |
| 11 | Harvest order requires a header covering the crop and settings within window | source-verified | Pass |
| 12 | `hire_contractor` reachable when `externalLaborAllowed`; capacity quoted | source-verified | Pass |
| 13 | All failure modes reachable through public tools | source-verified | Pass |

## Trace

- No caller-forged qualification opens the role: `setWorkerSpecialty` enforces the
  minSkill floor, `operatorQualifiedForOperation` re-checks specialty/skill/cert
  and `withinSpendAuthority`.
- Phase locks: workforce/wage tools are M/A/E; `schedule_maintenance` is E only.
- Cash gates: hiring cost (`HIRE_MARKET_BASE_COST_CENTS`, surged in peak phases)
  and the 6,000c exam fee; insufficient cash returns an enabling tool
  (`borrow_operating_line`).
- **Gap (F-03):** a standing machinery duty is not reachable through
  `setStandingDuty`; the agent must schedule field orders.
- **Gap (F-04):** a cultural friction — the market candidate has no specialty, so
  the agent must call `manage_workforce action=specialty` separately.

## Status

- Evidence class: `source-verified`
- Runtime probe: not performed
- Outcome: reachable (with F-03/F-04 friction)
