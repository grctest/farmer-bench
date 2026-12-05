# 04 — Alerts and windows

Stage question: does `transplantAlerts` publish readiness and expiry with the
next enabling tool, and does a missed window fail non-destructively?
**Yes in observation; enabling-tool hints are stripped in greenhouse status
(F102-03, Low).**

## Evidence matrix

| Gate | Evidence | Class |
|---|---|---|
| Alert builder | `transplantAlerts`: fires within 3 days of ready or health<90; messages cover not-ready countdown, ready-with-days-remaining, health concern, expired; `requires`/`enablingTool` map to `plant_transplants`, `raise_transplants`, `manage_greenhouse action=climate/status` (`transplants.ts:398-452`) | source-verified |
| Observation surfacing | `buildObservation` merges transplant alerts (first 8) with `deadlineDay`/`freshAsOfDay`; batch list with ready windows + health published (`observe-views.ts:4055-4084`) | source-verified |
| Greenhouse status | `manage_greenhouse action=status` returns batches (windows, health, cells) + alerts — but maps alerts to only `{id,message,severity}`, dropping `requires`/`enablingTool` (`greenhouse.ts:226-244`) | source-verified |
| Expiry handling | `useTransplantBatch` past window ⇒ `TRANSPLANT_EXPIRED` + enabling `raise_transplants`, state unchanged (`transplants.ts:305-311`); not-ready ⇒ `TRANSPLANT_NOT_READY` (`:298-304`); occupied field ⇒ `FIELD_OCCUPIED` (`:315-317`) — all non-destructive, batch preserved on every failure branch (removal only on success, `:346-349`) | source-verified |
| Window math | Ready/through absolute days computed across year boundary (`:147-149,225-231`); expiry pruned at next raise (stage 01) | source-verified |

## Trace

Night health advance → observation rebuild → alerts with enabling tools →
agent plants within window or raises anew after expiry. A missed window costs
the prepaid plug cost (sunk at raising) but corrupts nothing: no field
markers are stamped on failure paths, and markers from a stamped-but-failed
binding are cleared by scheduler paths (stage 02).

## Residuals

- Greenhouse-status alert hint stripping (F102-03) forces the agent to the
  observation view for the enabling tool; message text itself names tools
  (`call plant_transplants`, `call raise_transplants`), mitigating.
- Observation slice caps transplant alerts at 8 (`observe-views.ts:4070`);
  with 12 live batches the tail alerts rely on greenhouse status.
