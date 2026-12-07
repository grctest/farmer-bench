# Stage 6 — Observation and alerts

Goal: status tools disclose inventory, rate, window and next enabling tool.

## Evidence matrix

| Item | Symbol (file:line) | Evidence |
|---|---|---|
| Status tool | `get_amendment_status` (`registry/soil-amendments.ts:46-76`) | source-verified |
| Reports factors | `registry/soil-amendments.ts:63-73` | source-verified |
| Alerts wired | `observe-views.ts:3430`; `soil-amendments.ts:387-430` | source-verified |
| Inventory/window/remaining days | absent from the status payload | source-verified |

## Trace

Status is reachable every phase and read-only; it lists records and active factors. Expiry and over-application alerts reach observation.

## Assessment

Alerts are wired but the status read hides inventory, the application window and remaining duration, and the alert's enabling tool does not distinguish renewal from stopping a stack (**BI-05, Low**). Stage verdict: **partially functional**.
