# Stage 4 - Alerts and windows

Does `transplantAlerts` publish readiness and expiry with the next enabling tool, and
does a missed window fail non-destructively?

**Stage verdict: fully functional** (source-verified; runtime not re-probed).

## Evidence matrix

| Gate | Evidence | Class | Status |
|---|---|---|---|
| Exposed | `transplantAlerts` published by `manage_greenhouse action=status` (`src/farmbench/tools/registry/greenhouse.ts`); batches also listed there | source-verified | pass |
| Readiness | alert when `now >= readyDay - 3`, with days remaining until the window closes (`transplants.ts#transplantAlerts`) | source-verified | pass |
| Expiry | past `readyThrough` the alert says "past its planting window; call raise_transplants" with `severity: high` and `enablingTool: raise_transplants` | source-verified | pass |
| Health | health < 90 raises `manage_greenhouse action=climate` (or "plant now" when ready); < 60 is high severity | source-verified | pass |
| Tool naming | every alert carries `requires` and `enablingTool` from the same branch | source-verified | pass |
| Expired use | `useTransplantBatch` returns `TRANSPLANT_EXPIRED` with `enablingTool: raise_transplants` and does not mutate the batch | source-verified | pass |
| Not ready | `TRANSPLANT_NOT_READY` with `enablingTool: manage_greenhouse action=climate` | source-verified | pass |
| Non-destructive | `plant_transplants` rolls back the created work order when `useTransplantBatch` fails (returns the original state) | source-verified | pass |
| Occupied field | `FIELD_OCCUPIED` when the field has a stand or energy use | source-verified | pass |
| Durable | alerts are derived from persisted batches each read; no state is consumed | source-verified | pass |

## Trace

- Public tool: `manage_greenhouse action=status` (alerts + batches),
  `plant_transplants`.
- Engine: `transplantAlerts` (`transplants.ts:474`), `useTransplantBatch`
  (`transplants.ts:354`).
- Observation: alert ids `transplant:<batchId>`.
- Persisted state: batches with ready window year/day fields.
