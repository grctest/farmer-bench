# Stages 5–7: field conditions/wear, service/repair/lay-up, observation

Fixed evidence setup: seed 42, current ruleset, "standard diversified farm",
365 days. Runtime not re-probed.

## Evidence matrix

| Field | Stage 5 wear | Stage 6 service | Stage 7 observation |
|---|---|---|---|
| Public tool/action | work order | `repair_machine`; `lay_up_machine` | `get_machinery_status` |
| Registration & availability | machine bound | `machinery-repair.ts:43`; `machinery-logistics.ts:1394` | each tick |
| Handler | `applyMachineWear` | `repairQuoteCents`; `applyMachineLayUp` | `buildObservation` |
| Engine mutation | condition/hours | restore; lay-up store | none |
| Scheduler/Night | Night wear pass | unconditional Night pass | `observe-alerts.ts:3272` |
| Persisted state | `condition`, `engineHours` | `lastServiceEngineHours` | read-only |
| Observation/alert | service due | `MACHINE_COLD_EXPOSURE` | status rows |
| Ledger/NAV | resale recompute | repair/lay-up ledger | none |
| Exact symbol | `applyMachineWear` `machinery.ts` | `MACHINE_LAY_UP_COST_CENTS` `machinery-system.ts:2318` | `machinery.ts:1606` |
| Evidence class | source-verified | source-verified | source-verified |

## Stage 5 — Field conditions and wear

The blade is a machine row, so Night wear, breakdown hazard and grounding
apply to it like any machine. **Low BLF-01:** the row has
`fuel_capacity_l: null` and `fuel_l_per_hour: null`
(`equipment.json:480`, `:496`); diesel is debited from the loader power unit's
70 L tank (`defaultFuelCapacityL('loader')`, `machinery.ts:1448`), not the
blade. The prompt's attachment-level fuel claim is not source-verified.

## Stage 6 — Service, repair and lay-up

Repair entries are provider-visible (`machinery-repair.ts:43`);
`lay_up_machine` is provider-visible (`machinery-logistics.ts:1394`) and posts
one 8500¢ line (`machinery-system.ts:2318`) with explicit
`NO_COVERED_STORAGE`/`SHED_FAILED` codes.

## Stage 7 — Observation and alerts

`buildObservation` and `get_machinery_status` expose condition, hours, service
and fuel rows (`observe.ts:229-256`); cold exposure maps to `lay_up_machine`
(`observe-alerts.ts:3272`).

## Stage verdicts

| Stage | Verdict | Reason |
|---|---|---|
| 5 Wear | Fully functional | wear/hazard/grounding run on the machine row; BLF-01 is a Low doc claim |
| 6 Service | Fully functional | repair and lay-up are live with explicit codes |
| 7 Observation | Fully functional | status and alerts disclose state and next tool |
