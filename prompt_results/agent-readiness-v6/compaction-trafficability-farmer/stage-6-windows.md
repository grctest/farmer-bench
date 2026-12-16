# Stage 6 - Windows (work windows, microclimate)

Verdict: **Fully functional**. Evidence class: **source-verified**; runtime not re-probed.

## Evidence matrix

| Gate | Result | Evidence |
|---|---|---|
| Exposed | pass | `manage_work_windows {action:read|enable}`, `get_field_microclimate` registered. |
| Reachable | pass | Read-only unless enabling. |
| Executed | pass | `src/farmbench/engine/work-windows.ts#workWindowForDay` and `#assessWorkWindow` produce spray/harvest/outdoor verdicts; `#advanceWorkWindowNight` runs from `src/farmbench/engine/labor-system.ts:540` (owner-only farms included). |
| Effective | pass | Smoke, lightning and trafficability statuses feed `workWindowGateForOrder` at booking and activation.
| Observable / recoverable | pass | `workWindowAlerts` names blocked operations and the restart delay; windows are default-enabled and cache per day.
| Settled / durable | pass | The day's window persists until the next Night.
| Repeatable / economical | pass | Next-day recovery recomputes.

## Trace

- Engine: `workWindowForDay`, `advanceWorkWindowNight`, `assessWorkWindow`, `workWindowAlerts`, `workWindowGate`, `workWindowGateForOrder`, `workWindowOperationForOrder`.
- Night caller: `createLaborSystem`.
- Persisted state: `extendedSystems.workWindow.today`.
- Observation/alert: window alerts.
- Ledger/NAV: none.
- Exact symbols as above.

## Notes

No defect found.
