# Stage 6 — Observation and alerts

Goal: status/scouting tools and `buildObservation` disclose inventory, rate, window and the next enabling tool.

## Evidence matrix

| Item | Symbol (file:line) | Evidence |
|---|---|---|
| Status tool | `get_amendment_status` (`registry/soil-amendments.ts:46-76`), `phase: '*'`, `readOnly` | source-verified |
| Status payload | records + `uptakeFactor` + `waterFactor` + `nitrogenCreditKgHa` (`registry/soil-amendments.ts:63-73`) | source-verified |
| Expiry / over-apply alerts | `soil-amendments.ts:387-430` `amendmentAlerts` | source-verified |
| Alerts wired into observation | `observe-views.ts:3430` `...soilAmendmentAlerts(state)` | source-verified |
| Alert enabling tool | `soil-amendments.ts:415`, `:424` both `apply_soil_amendment` | source-verified |
| Inventory disclosed by status? | `registry/soil-amendments.ts:63-73` (no inventory) | source-verified |
| Window disclosed? | same (no window state) | source-verified |

## Trace

`get_amendment_status` is reachable every phase and reports active factors but not the amendment inventory, the application window, remaining duration, or the next enabling tool. Expiry/over-application events reach `buildObservation` through `amendmentAlerts`.

## Assessment

Expiry/waste alerts exist and are wired. The status read is thin: a hidden expiry (only 30-day alert), no inventory, and no window hint is real agent friction. Finding **BC-05 (Low/Medium)**. Stage verdict: **partially functional**.
