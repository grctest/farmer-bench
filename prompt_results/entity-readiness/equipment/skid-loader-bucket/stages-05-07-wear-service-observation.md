# Stages 5–7: field conditions/wear, service/repair/lay-up, observation

Fixed evidence setup: seed 42, current ruleset, "standard diversified farm",
365 days. Runtime not re-probed.

## Evidence matrix

| Field | Stage 5 wear | Stage 6 service | Stage 7 observation |
|---|---|---|---|
| Public tool/action | work order | `repair_machine`; `lay_up_machine` | `get_machinery_status` |
| Registration & availability | machine bound | repair entries `machinery-repair.ts:43`; lay-up `machinery-logistics.ts:1394` | observation each tick |
| Handler | `applyMachineWear` | `repairQuoteCents`; `applyMachineLayUp` | `buildObservation` |
| Engine mutation | condition/hours | condition/hours restore; lay-up store | none |
| Scheduler/Night | `machinery-system.ts` Night wear | unconditional Night pass | `observe-alerts.ts:3272` |
| Persisted state | `condition`, `engineHours` | `condition`, `lastServiceEngineHours` | read-only |
| Observation/alert | service due | `MACHINE_COLD_EXPOSURE` alert | status rows |
| Ledger/NAV | resale recompute | repair/lay-up ledger | none |
| Exact symbol | `applyMachineWear` `machinery.ts` | `MACHINE_LAY_UP_COST_CENTS` `machinery-system.ts:2318` | `machinery.ts:1606` |
| Evidence class | source-verified | source-verified | source-verified |

## Stage 5 — Field conditions and wear

- Wear, breakdown hazard and grounding run in the Night pass for every
  machine in the fleet; the attachment is a machine row, so it receives them.
- **Low SLB-02:** the attachment row has `fuel_capacity_l: null` and
  `fuel_l_per_hour: null` (`equipment.json:451`, `:467`). Diesel is debited
  from the loader power unit's 70 L tank (`defaultFuelCapacityL('loader')`
  `machinery.ts:1448`), not from the attachment. The design is correct for an
  implement, but the prompt's claim that the attachment itself has a 70 L tank
  / 5 L/h is not source-verified.

## Stage 6 — Service, repair and lay-up

- Repair entries are provider-visible (`machinery-repair.ts:43`), service
  clock and `repairQuoteCents` are engine functions.
- `lay_up_machine` is provider-visible (`machinery-logistics.ts:1394`) and
  posts one `MACHINE_LAY_UP_COST_CENTS = 8500` ledger line
  (`machinery-system.ts:2318`), returning explicit
  `NO_COVERED_STORAGE`/`SHED_FAILED` codes (per the resolved COMMON-08 note).
- Cold exposure is observed with an enabling-tool mapping
  (`observe-alerts.ts:3272`).

## Stage 7 — Observation and alerts

- `buildObservation` and `get_machinery_status` expose per-machine condition,
  hours, service and fuel rows (`observe.ts:229-256`).
- Lay-up/cold exposure is mapped to `lay_up_machine`
  (`machinery.ts:1606`; `observe-alerts.ts:3272`), so the next tool is
  disclosed.

## Stage verdicts

| Stage | Verdict | Reason |
|---|---|---|
| 5 Wear | Fully functional | wear/hazard/grounding run on the machine row; SLB-02 is a Low doc claim |
| 6 Service | Fully functional | repair and lay-up are live with explicit codes |
| 7 Observation | Fully functional | status and alerts disclose state and next tool |
