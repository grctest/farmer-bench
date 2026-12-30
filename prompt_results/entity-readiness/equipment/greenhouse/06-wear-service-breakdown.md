# 6. Wear, service and breakdown

## Evidence matrix

| Mechanic | Source symbol | Evidence | Result |
|---|---|---|---|
| Controller fault seeding | `advanceGreenhouseNight` (`greenhouse-climate.ts:488-503`) | `uniform(seed,'machinery.breakdown',day,'greenhouse-fault:<field>',0) < 0.004` | pass |
| Fault kinds | same block | uniform `<1/3` heater, `<2/3` vent else sensor | pass |
| Duration | `GREENHOUSE_FAULT_DURATION_DAYS = 7`; `untilDay = ordinal + 7` | pass |
| Fault removes the control | `setGreenhouseClimate` (`:189-200`) refuses `CONTROLLER_FAULT` when `fault.kind === 'sensor'` or the requested mode matches the faulted component | pass |
| Fault drives climate off target | night sets `inside = outside + 3` and `humidity += 6` when faulted | pass |
| Disease rises with fault | `humidity + 6` feeds the 78 % threshold | pass |
| Fault self-clears | `ordinal > untilDay` → `fault = undefined`, `postGreenhouseFaultResidual` books 1,500 c `repairs` (only if cash covers it) | pass |
| Service is priced and idempotent | `serviceGreenhouseClimate` (`:726`) — `GREENHOUSE_SERVICE_COST_CENTS = 2,500`, `ALREADY_SERVICED` via `lastServiceOrdinal`, `NO_FAULT`, `INSUFFICIENT_FUNDS` | pass |
| Fault observable | `greenhouseAlerts` (`:806`) emits `greenhouse:fault:<field>` with `enablingTool: manage_greenhouse action=service`; status publishes `fault` and `nextTool` | pass |
| A broken controller cannot report ideal conditions | status uses the settlement disease factor; observation still uses the bare helper (**F-10**) | partial |
| Fault causes frost exposure | none; frost gate reads `frostBufferC` only | **gap F-04** |

## Trace

fault roll → persisted `greenhouseClimate.fault` → observation alert →
`manage_greenhouse action=service` → `serviceGreenhouseClimate` → ledger
`repairs` debit / `cash` credit → fault cleared, `lastServiceOrdinal` stamped
→ invariant bounds `fault.untilDay` (`invariants-extra.ts:1298-1310`).

## Result

**Partially functional** (source-verified).
